import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(new URL("../package.json", import.meta.url)),
  { Pool } = require("pg");
const original = process.env.DATABASE_URL;
if (!original) throw Error("Run in the Dev Container.");
const pool = new Pool({ connectionString: original }),
  schema = "qa_partner_" + randomUUID().replaceAll("-", "");
let db;
try {
  await pool.query("CREATE SCHEMA " + schema);
  const url = new URL(original);
  url.searchParams.set("options", "-c search_path=" + schema);
  process.env.DATABASE_URL = url.toString();
  ({ db } = await import("../../../packages/prisma/src/index.ts"));
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL search_path TO " + schema);
    await client.query(
      "CREATE TABLE orders(id uuid PRIMARY KEY,status text);CREATE TABLE store_order_details(order_id uuid PRIMARY KEY,payload jsonb);",
    );
    for (const file of [
      "016_delivery_fleet.sql",
      "018_delivery_profiles.sql",
      "020_delivery_dispatch.sql",
      "021_dispatch_workflow.sql",
      "024_partner_portal.sql",
 "025_partner_details.sql",
    ]) {
      let sql = await readFile(
        new URL(
          "../../../packages/postgres/migrations/" + file,
          import.meta.url,
        ),
        "utf8",
      );
      await client.query(sql);
    }
    await client.query(
      "CREATE TABLE store_support_tickets(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),customer_id text,subject text,order_id uuid,status text DEFAULT 'open',version int DEFAULT 1,created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now());CREATE TABLE store_support_messages(id uuid DEFAULT gen_random_uuid(),ticket_id uuid,sender text,message text,created_at timestamptz DEFAULT now());",
    );
    await client.query("COMMIT");
  } finally {
    client.release();
  }
  const portal = await import("../../../packages/prisma/src/partner-portal.ts");
  const fleet = await import("../../../packages/prisma/src/delivery-fleet.ts");
  const growth = await import("../../../packages/prisma/src/store-growth.ts");
  const { partnerRoutes } = await import("./partner-routes.ts");
  const people = await portal.partnerDirectory(),
    one = people[0],
    two = people[1];
  assert.ok(one && two);
  assert.deepEqual(Object.keys(one).sort(), ["code", "id", "name"]);
  const req = (path, token, body) =>
    partnerRoutes.request("http://local" + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  assert.equal((await req("/me")).status, 401);
  assert.equal((await req("/earnings")).status, 401, "earnings require authentication");
  assert.equal(
    (await req("/login", null, { identity: one.id, password: "wrong" })).status,
    401,
  );
  const login = await req("/login", null, {
    identity: one.id,
    password: one.name,
  });
  assert.equal(login.status, 200);
  const { token } = await login.json();
  const other = (await portal.partnerLogin(two.id, two.name)).token;
  assert.equal(await portal.partnerIdentity(token), one.id);
  const saved = await pool.query(
    "SELECT token_hash FROM " + schema + ".store_partner_sessions",
  );
  assert.ok(saved.rows.every((row) => row.token_hash !== token));
  assert.equal((await req("/duty", token, { onDuty: "false" })).status, 400);
  await req("/duty", token, { onDuty: false });
  assert.equal(
    (await fleet.deliveryPeople()).find((p) => p.id === one.id).onDuty,
    false,
  );
  await req("/duty", token, { onDuty: true });
  assert.equal(
    (await req("/vehicle", token, { vehicleType: "Plane" })).status,
    400,
  );
  await req("/vehicle", token, { vehicleType: "Van" });
  assert.equal(
    (await fleet.deliveryPeople()).find((p) => p.id === one.id).vehicleType,
    "Van",
  );
  const order = randomUUID(),
    foreign = randomUUID(),
    now = Date.now();
  for (const id of [order, foreign]) {
    await pool.query("INSERT INTO " + schema + ".orders VALUES($1,$2)", [
      id,
      "confirmed",
    ]);
    await pool.query(
      "INSERT INTO " + schema + ".store_order_details VALUES($1,$2::jsonb)",
      [
        id,
        JSON.stringify({
          confirmedAt: new Date(now - 6 * 3600000).toISOString(),
          recipient: {
            name: "Isolated customer",
            city: "Tokyo",
            address: "QA only",
          },
          payment: { state: id===foreign?"cancelled":"paid" },
          deliveryPerson: { id: one.id, name: one.name },
          tracking: { stage: "out_for_delivery", history: [] },
        }),
      ],
    );
  }
  await pool.query(
    "INSERT INTO " +
      schema +
      ".store_delivery_assignments(person_id,order_id,dispatched_at) VALUES($1,$2,now())",
    [one.id, order],
  );
  assert.equal(
    (await req("/orders/" + order + "/complete", other, {})).status,
    403,
    "other driver cannot complete",
  );
  assert.equal((await req("/duty",token,{onDuty:false})).status,409,"busy driver cannot go off duty");
  const mine = await portal.partnerProfile(one.id),
    notMine = await portal.partnerProfile(two.id);
  assert.equal(mine.orders[0].id, order);
  assert.equal(notMine.orders.length, 0);
  assert.equal(
    (
      await req("/support", token, {
        subject: "Address issue",
        message: "Please check the address.",
        orderId: foreign,
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await req("/support", token, {
        subject: "Address issue",
        message: "Please check the address.",
        orderId: order,
      })
    ).status,
    200,
  );
  const driverInbox=await growth.tickets(null,"delivery");assert.equal(driverInbox.length,1);assert.equal((await growth.tickets(null,"customer")).length,0);
 const tickets = await growth.tickets(null),
    thread = tickets[0];
  assert.ok(thread.subject.startsWith("[Delivery · " + one.name + "]"));
  assert.equal(thread.orderId, order);
  assert.equal(
    (
      await req("/support/" + thread.id + "/reply", other, {
        message: "Not mine",
      })
    ).status,
    404,
    "ticket ownership",
  );
  await growth.replyTicket(
    thread.id,
    null,
    "Staff is checking the address.",
    "in_progress",
  );
  assert.equal(
    (await portal.partnerProfile(one.id)).tickets[0].messages.length,
    2,
  );
  assert.equal((await portal.partnerProfile(two.id)).tickets.length, 0);
  assert.equal(
    (await req("/orders/" + order + "/complete", token, {})).status,
    200,
  );
  assert.equal(
    (await req("/orders/" + order + "/complete", token, {})).status,
    200,
    "completion retry is idempotent",
  );
  assert.equal((await req("/duty",token,{onDuty:false})).status,200,"completed driver can go off duty");
  const earned = await (await req("/earnings", token)).json();
  assert.equal(earned.week.deliveries, 1, "one idempotently completed assignment");
  assert.equal(earned.week.amount, 500);
  assert.equal(earned.recent[0].orderId, order);
  assert.equal((await (await req("/earnings", other)).json()).week.amount, 0, "earnings remain private");
  const after = await portal.partnerProfile(one.id);
  assert.equal(after.completedOrders, 1);
  assert.equal(after.orders[0].active, false);
  assert.equal(
    after.orders[0].recipient,
    null,
    "released orders hide customer address",
  );
  assert.equal(
    (await fleet.deliveryPeople()).find((p) => p.id === one.id).completedOrders,
    1,
  );
  // Automatic milestone progression remains active and a completed courier can be reused.
  const { syncAutomaticDeliveries } = await import(
    "../../../packages/prisma/src/automatic-delivery.ts"
  );
  await pool.query(
    "UPDATE " + schema + ".store_delivery_people SET on_duty=(id=$1)",
    [one.id],
  );
  await pool.query(
    "UPDATE " +
      schema +
      ".store_order_details SET payload=$2::jsonb WHERE order_id=$1",
    [
      foreign,
      JSON.stringify({
        confirmedAt: new Date(now).toISOString(),
        recipient: { city: "Tokyo" },
        payment: { state: "paid" },
      }),
    ],
  );
  await syncAutomaticDeliveries(now + 3600000);
  assert.equal(
    (await portal.partnerOrders(one.id)).find((o) => o.id === foreign).stage,
    "shipped",
  );
  await syncAutomaticDeliveries(now + 5 * 3600000);
  assert.equal(
    (await portal.partnerOrders(one.id)).find((o) => o.id === foreign)
      .canComplete,
    true,
  );
  await syncAutomaticDeliveries(now + 15 * 3600000);
  assert.equal((await portal.partnerProfile(one.id)).completedOrders, 2);
  // The earnings endpoint must not inherit the profile's 30-assignment limit.
  for(let i=0;i<34;i++){
    const id=randomUUID(),cancelled=i===33;
    await pool.query("INSERT INTO "+schema+".orders VALUES($1,$2)",[id,cancelled?'cancelled':'confirmed']);
    await pool.query("INSERT INTO "+schema+".store_order_details VALUES($1,$2::jsonb)",[id,JSON.stringify({deliveryPerson:{id:one.id},tracking:{stage:'delivered',history:[{stage:'delivered',at:new Date().toISOString()}]}})]);
    await pool.query("INSERT INTO "+schema+".store_delivery_assignments(person_id,order_id,released_at) VALUES($1,$2,now()),($1,$2,now())",[one.id,id]);
    // An old courier's released assignment must not earn the current courier's delivery.
    await pool.query("INSERT INTO "+schema+".store_delivery_assignments(person_id,order_id,released_at) VALUES($1,$2,now())",[two.id,id]);
  }
  const full=await (await req("/earnings",token)).json();
  assert.equal(full.week.deliveries,34,"earnings include more than 30, deduplicate assignments and exclude cancellations");
  assert.equal(full.week.amount,17000);
  assert.equal(full.recent.length,20);
  assert.equal((await (await req("/earnings",other)).json()).week.amount,0,"prior couriers cannot claim reassigned completions");
  await req("/logout", token, {});
  assert.equal((await req("/me", token)).status, 401, "logout revokes session");
  await pool.query(
    "UPDATE " +
      schema +
      ".store_partner_sessions SET expires_at=now()-interval '1 second'",
  );
  assert.equal(
    (await req("/me", other)).status,
    401,
    "expired sessions rejected",
  );
  for (let i = 0; i < 10; i++)
    await portal.partnerLogin("missing driver", "wrong").catch(() => {});
  await assert.rejects(
    () => portal.partnerLogin("missing driver", "wrong"),
    (e) => e.status === 429,
  );
  console.log(
    "Partner integration passed: scoped login, hashed/revocable sessions, shared duty/vehicle, own orders only, completion retry, staff support round-trip, history privacy, automatic milestones and driver reuse. Isolated schema only.",
  );
} finally {
  if (db) await db.$disconnect();
  process.env.DATABASE_URL = original;
  await pool.query("DROP SCHEMA IF EXISTS " + schema + " CASCADE");
  await pool.end();
}
