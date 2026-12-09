import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PartnerLogin,
  PartnerDuty,
  PartnerVehicle,
  PartnerSupport,
  normalizePartnerName,
} from "./partner-portal.ts";
test("partner duty is boolean and vehicle choices are constrained", () => {
  assert.equal(PartnerDuty.safeParse({ onDuty: "false" }).success, false);
  assert.equal(
    PartnerVehicle.safeParse({ vehicleType: "Spaceship" }).success,
    false,
  );
  assert.equal(PartnerVehicle.parse({ vehicleType: "Van" }).vehicleType, "Van");
});
test("partner sign-in and support validate bounded inputs", () => {
  assert.equal(
    PartnerLogin.safeParse({ identity: "", password: "" }).success,
    false,
  );
  assert.equal(
    PartnerSupport.safeParse({ subject: "Help", message: "x".repeat(2001) })
      .success,
    false,
  );
  assert.equal(
    PartnerSupport.safeParse({
      subject: "Help",
      message: "Where is the customer?",
      orderId: "another-driver",
    }).success,
    false,
  );
  assert.equal(normalizePartnerName(" Ｒajesh   Kumar "), "rajesh kumar");
});
