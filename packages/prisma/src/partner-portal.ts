import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./index.ts";
import { StoreError } from "./store.ts";
import { tickets, replyTicket } from "./store-growth.ts";
import { completeFleetDelivery,assertCanGoOffDuty } from "./delivery-fleet.ts";
import { normalizePartnerName } from "../../api-contracts/src/partner-portal.ts";
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export async function partnerDirectory() {
  return db.$queryRaw<
    Array<{ id: string; name: string; code: string }>
  >`SELECT id,name,code FROM store_delivery_people ORDER BY name,id LIMIT 500`;
}
export async function partnerLogin(identity: string, password: string) {
  const key = hash(normalizePartnerName(identity));
  const limits = await db.$queryRaw<
    Array<{ attempts: number }>
  >`INSERT INTO store_partner_login_limits(identity_hash,attempts) VALUES(${key},1) ON CONFLICT(identity_hash) DO UPDATE SET attempts=CASE WHEN store_partner_login_limits.window_started<now()-interval '5 minutes' THEN 1 ELSE store_partner_login_limits.attempts+1 END,window_started=CASE WHEN store_partner_login_limits.window_started<now()-interval '5 minutes' THEN now() ELSE store_partner_login_limits.window_started END RETURNING attempts`;
  if (limits[0].attempts > 10)
    throw new StoreError(
      429,
      "LOGIN_LIMIT",
      "Too many attempts. Try again in five minutes.",
    );
  const rows = await db.$queryRaw<
    Array<{ id: string; name: string }>
  >`SELECT id,name FROM store_delivery_people WHERE id::text=${identity} OR lower(btrim(name))=lower(${identity.trim()}) ORDER BY id LIMIT 2`;
  const person = rows.length === 1 ? rows[0] : null;
  const expected = hash(
    normalizePartnerName(person?.name ?? randomBytes(32).toString("hex")),
  );
  if (
    !person ||
    !timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(hash(normalizePartnerName(password)), "hex"),
    )
  )
    throw new StoreError(
      401,
      "BAD_LOGIN",
      "Choose your driver name and enter that name as the password.",
    );
  const token = randomBytes(32).toString("base64url");
  await db.$executeRaw`DELETE FROM store_partner_sessions WHERE expires_at<now()`;
  await db.$executeRaw`INSERT INTO store_partner_sessions(token_hash,person_id,expires_at) VALUES(${hash(token)},${person.id}::uuid,now()+interval '12 hours')`;
  return { token };
}
export async function partnerIdentity(token: string) {
  if (!/^[a-zA-Z0-9_-]{43}$/.test(token))
    throw new StoreError(401, "PARTNER_SESSION", "Please sign in again.");
  const rows = await db.$queryRaw<
    Array<{ personId: string }>
  >`SELECT person_id AS "personId" FROM store_partner_sessions WHERE token_hash=${hash(token)} AND expires_at>now()`;
  if (!rows[0])
    throw new StoreError(401, "PARTNER_SESSION", "Please sign in again.");
  return rows[0].personId;
}
export async function partnerLogout(token: string) {
  await db.$executeRaw`DELETE FROM store_partner_sessions WHERE token_hash=${hash(token)}`;
}
export async function partnerOrders(personId: string) {
  const rows = await db.$queryRaw<
    Array<{
      id: string;
      assignedAt: Date;
      releasedAt: Date | null;
      dispatchedAt: Date | null;
      status: string;
      payload: any;
    }>
  >`SELECT a.order_id AS id,a.assigned_at AS "assignedAt",a.released_at AS "releasedAt",a.dispatched_at AS "dispatchedAt",o.status,d.payload FROM store_delivery_assignments a JOIN orders o ON o.id=a.order_id JOIN store_order_details d ON d.order_id=o.id WHERE a.person_id=${personId}::uuid ORDER BY (a.released_at IS NULL) DESC,a.assigned_at DESC LIMIT 30`;
  return rows.map((row) => ({
    id: row.id,
    assignedAt: row.assignedAt,
    releasedAt: row.releasedAt,
    active: !row.releasedAt,
    status: row.status,
    stage: row.payload.tracking?.stage ?? "confirmed",
    expectedDeliveryAt: row.payload.tracking?.expectedDeliveryAt,
    confirmedAt: row.payload.confirmedAt,
    canComplete:
      !row.releasedAt &&
      !!row.dispatchedAt &&
      row.payload.tracking?.stage === "out_for_delivery",
    recipient: row.releasedAt ? null : row.payload.recipient,
    history: row.payload.tracking?.history ?? [],
    itemCount: (row.payload.items ?? []).reduce(
      (n: number, item: any) => n + Number(item.quantity ?? 0),
      0,
    ),
  }));
}
export async function partnerProfile(personId: string) {
  const people = await db.$queryRaw<
    Array<Record<string, any>>
  >`SELECT p.id,p.name,p.code,p.on_duty AS "onDuty",p.zones,p.experience_years AS "experienceYears",p.rating,p.vehicle_type AS "vehicleType",p.profile_details AS "profileDetails",(SELECT count(DISTINCT a.order_id)::int FROM store_delivery_assignments a JOIN store_order_details d ON d.order_id=a.order_id WHERE a.person_id=p.id AND d.payload->'tracking'->>'stage'='delivered' AND d.payload->'deliveryPerson'->>'id'=p.id::text) AS "completedOrders" FROM store_delivery_people p WHERE p.id=${personId}::uuid`;
  if (!people[0])
    throw new StoreError(401, "PARTNER_SESSION", "Please sign in again.");
  return {
    ...people[0],
    orders: await partnerOrders(personId),
    tickets: await tickets("partner:" + personId),
  };
}
export async function setPartnerDuty(personId: string, onDuty: boolean) {
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(2026110216)`;
    if(!onDuty)await assertCanGoOffDuty(tx,personId);
    await tx.$executeRaw`UPDATE store_delivery_people SET on_duty=${onDuty} WHERE id=${personId}::uuid`;
  });
}
export async function setPartnerVehicle(personId: string, vehicleType: string) {
  await db.$executeRaw`UPDATE store_delivery_people SET vehicle_type=${vehicleType} WHERE id=${personId}::uuid`;
}
export async function finishPartnerOrder(personId: string, orderId: string) {
  await completeFleetDelivery(orderId, personId);
}
export async function partnerSupport(
  personId: string,
  input: { subject: string; message: string; orderId?: string },
) {
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${"support:partner:" + personId},0))`;
    if (input.orderId) {
      const owned = await tx.$queryRaw<
        Array<{ id: string }>
      >`SELECT id FROM store_delivery_assignments WHERE person_id=${personId}::uuid AND order_id=${input.orderId}::uuid LIMIT 1`;
      if (!owned.length)
        throw new StoreError(
          404,
          "ORDER_NOT_FOUND",
          "This order is not assigned to you.",
        );
    }
    const count = await tx.$queryRaw<
      Array<{ n: bigint }>
    >`SELECT count(*) AS n FROM store_support_tickets WHERE customer_id=${"partner:" + personId} AND created_at>now()-interval '1 day'`;
    if (Number(count[0].n) >= 10)
      throw new StoreError(
        429,
        "SUPPORT_LIMIT",
        "You can open up to 10 requests a day.",
      );
    const people = await tx.$queryRaw<
      Array<{ name: string }>
    >`SELECT name FROM store_delivery_people WHERE id=${personId}::uuid`;
    const rows = await tx.$queryRaw<
      Array<{ id: string }>
    >`INSERT INTO store_support_tickets(customer_id,subject,order_id) VALUES(${"partner:" + personId},${"[Delivery · " + people[0].name + "] " + input.subject},${input.orderId ?? null}::uuid) RETURNING id`;
    await tx.$executeRaw`INSERT INTO store_support_messages(ticket_id,sender,message) VALUES(${rows[0].id}::uuid,'customer',${input.message})`;
  });
}
export async function partnerReply(
  personId: string,
  ticketId: string,
  message: string,
) {
  return replyTicket(ticketId, "partner:" + personId, message);
}
