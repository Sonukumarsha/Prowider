import { randomUUID } from "node:crypto";
import { connectToDatabase } from "@/lib/db";
import { errorResponse, readJson } from "@/lib/http";
import { applyPaymentSuccess, signPaymentPayload, validatePaymentSignature } from "@/lib/payment";
import { Provider, Subscription } from "@/lib/models";
import { requireTestToolsAccess } from "@/lib/test-auth";
import { z } from "zod";

export const runtime = "nodejs";
const paymentTestSchema = z.object({
  providerCode: z.string().regex(/^P0[1-8]$/),
});

export async function POST(request: Request) {
  try {
    requireTestToolsAccess(request);
    const input = paymentTestSchema.parse(await readJson(request));
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;
    if (!secret || secret.length < 24) {
      return Response.json(
        { error: "Configure PAYMENT_WEBHOOK_SECRET to simulate payment webhooks." },
        { status: 503 },
      );
    }
    await connectToDatabase();
    const provider = await Provider.findOne({ code: input.providerCode }).exec();
    if (!provider) {
      return Response.json({ error: "Provider was not found." }, { status: 404 });
    }

    const subscription = await Subscription.create({
      providerCode: input.providerCode,
      plan: "monthly",
      amountMinor: 29900,
      currency: "INR",
      idempotencyKey: `test-${randomUUID()}`,
      status: "pending",
    });
    const event = {
      eventId: `test-payment-${randomUUID()}`,
      subscriptionId: subscription._id.toString(),
    };
    const rawBody = JSON.stringify(event);
    validatePaymentSignature(rawBody, signPaymentPayload(rawBody, secret));
    const result = await applyPaymentSuccess(event);
    return Response.json({
      subscriptionId: subscription._id.toString(),
      providerCode: input.providerCode,
      ...result,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
