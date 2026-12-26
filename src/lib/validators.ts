import { z } from "zod";

const trimmedText = (maximum: number) =>
  z.string().trim().min(1).max(maximum);

export const enquirySchema = z.object({
  name: trimmedText(100),
  mobile: z
    .string()
    .trim()
    .min(7)
    .max(24)
    .regex(/^[+\d\s().-]+$/, "Enter a valid phone number."),
  city: trimmedText(100),
  serviceCode: z.string().trim().regex(/^SVC-[1-3]$/),
  description: trimmedText(2000),
});

export const subscribeSchema = z.object({
  providerCode: z.string().trim().regex(/^P0[1-8]$/),
  plan: z.literal("monthly"),
  idempotencyKey: z.string().trim().min(16).max(128),
});

export const paymentSuccessSchema = z.object({
  eventId: z.string().trim().min(8).max(128),
  subscriptionId: z.string().regex(/^[a-f\d]{24}$/i),
});

export const testLeadSchema = enquirySchema.pick({ serviceCode: true });

export const concurrencySchema = z.object({
  serviceCode: z.string().trim().regex(/^SVC-[1-3]$/),
  count: z.union([z.literal(10), z.literal(20)]),
});

export const providerStatusSchema = z.object({
  providerCode: z.string().trim().regex(/^P0[1-8]$/),
  isActive: z.boolean(),
});
