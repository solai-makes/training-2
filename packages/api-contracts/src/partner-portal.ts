import { z } from "zod";
export const PartnerLogin = z.object({
  identity: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(100),
});
export const PartnerDuty = z.object({ onDuty: z.boolean() });
export const PartnerVehicle = z.object({
  vehicleType: z.enum(["Bicycle", "Motorcycle", "Car", "Van", "Walking"]),
});
export const PartnerSupport = z.object({
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(1).max(2000),
  orderId: z.uuid().optional(),
});
export const PartnerReply = z.object({
  message: z.string().trim().min(1).max(2000),
});
export const normalizePartnerName = (value: string) =>
  value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
