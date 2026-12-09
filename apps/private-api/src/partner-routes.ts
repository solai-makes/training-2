import {partnerEarnings} from '../../../packages/prisma/src/partner-earnings.ts';
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import {
  PartnerLogin,
  PartnerDuty,
  PartnerVehicle,
  PartnerSupport,
  PartnerReply,
} from "../../../packages/api-contracts/src/partner-portal.ts";
import * as portal from "../../../packages/prisma/src/partner-portal.ts";
import { StoreError } from "../../../packages/prisma/src/store.ts";
import { syncAutomaticDeliveries } from "../../../packages/prisma/src/automatic-delivery.ts";
export const partnerRoutes = new Hono<{
  Variables: { personId: string; partnerToken: string };
}>();
partnerRoutes.use("*", async (c, next) => {
  let local = false;
  try {
    local =
      new URL(process.env.COGNITO_LOCAL_ENDPOINT ?? "").hostname ===
      "cognito-local";
  } catch {}
  if (!local)
    return c.json(
      {
        message:
          "Name-based partner sign-in is available only in the local training environment.",
      },
      403,
    );
  c.header("Cache-Control", "no-store");
  await next();
});
partnerRoutes.use(
  "*",
  bodyLimit({
    maxSize: 10000,
    onError: (c) => c.json({ message: "Request is too large." }, 413),
  }),
);
partnerRoutes.onError((error, c) => {
  if (error instanceof StoreError)
    return c.json(
      { code: error.code, message: error.message },
      error.status as 400,
    );
  return c.json(
    { message: "Partner service is unavailable. Please try again." },
    500,
  );
});
async function input<T>(c: any, schema: z.ZodType<T>) {
  const result = schema.safeParse(await c.req.json().catch(() => null));
  if (!result.success)
    throw new StoreError(400, "INVALID_INPUT", "Check the supplied fields.");
  return result.data;
}
partnerRoutes.get("/directory", async (c) =>
  c.json({ items: await portal.partnerDirectory() }),
);
partnerRoutes.post("/login", async (c) => {
  const data = await input(c, PartnerLogin);
  return c.json(await portal.partnerLogin(data.identity, data.password));
});
partnerRoutes.use("*", async (c, next) => {
  const token = c.req.header("Authorization")?.replace(/^Bearer /, "") ?? "";
  c.set("personId", await portal.partnerIdentity(token));
  c.set("partnerToken", token);
  await next();
});
partnerRoutes.get("/me", async (c) =>
  c.json(await portal.partnerProfile(c.get("personId"))),
);
partnerRoutes.get("/earnings", async c => c.json(await partnerEarnings(c.get("personId"))));
partnerRoutes.post("/logout", async (c) => {
  await portal.partnerLogout(c.get("partnerToken"));
  return c.json({ ok: true });
});
partnerRoutes.post("/duty", async (c) => {
  const data = await input(c, PartnerDuty);
  await portal.setPartnerDuty(c.get("personId"), data.onDuty);
  await syncAutomaticDeliveries();
  return c.json({ ok: true });
});
partnerRoutes.post("/vehicle", async (c) => {
  const data = await input(c, PartnerVehicle);
  await portal.setPartnerVehicle(c.get("personId"), data.vehicleType);
  return c.json({ ok: true });
});
partnerRoutes.post("/orders/:id/complete", async (c) => {
  const id = z.uuid().safeParse(c.req.param("id"));
  if (!id.success) throw new StoreError(400, "INVALID_ORDER", "Invalid order.");
  await portal.finishPartnerOrder(c.get("personId"), id.data);
  return c.json({ ok: true });
});
partnerRoutes.post("/support", async (c) => {
  await portal.partnerSupport(
    c.get("personId"),
    await input(c, PartnerSupport),
  );
  return c.json({ ok: true });
});
partnerRoutes.post("/support/:id/reply", async (c) => {
  const id = z.uuid().safeParse(c.req.param("id"));
  if (!id.success)
    throw new StoreError(400, "INVALID_TICKET", "Invalid support request.");
  const data = await input(c, PartnerReply);
  await portal.partnerReply(c.get("personId"), id.data, data.message);
  return c.json({ ok: true });
});
