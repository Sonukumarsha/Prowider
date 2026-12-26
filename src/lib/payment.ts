import { createHmac, timingSafeEqual } from "node:crypto";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { PaymentEvent, Provider, Subscription } from "@/lib/models";
import { broadcastDashboardUpdate } from "@/lib/realtime";
import { paymentSuccessSchema } from "@/lib/validators";
import type { z } from "zod";

type PaymentSuccess = z.infer<typeof paymentSuccessSchema>;

export function signPaymentPayload(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function validatePaymentSignature(
  rawBody: string,
  signature: string | null,
): void {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || secret.length < 24) {
    throw new HttpError(
      "Payment webhooks are disabled until PAYMENT_WEBHOOK_SECRET is configured with at least 24 characters.",
      503,
    );
  }
  if (!signature || !/^[a-f\d]{64}$/i.test(signature)) {
    throw new HttpError("Invalid payment webhook signature.", 401);
  }
  const expected = Buffer.from(signPaymentPayload(rawBody, secret), "hex");
  const supplied = Buffer.from(signature, "hex");
  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    throw new HttpError("Invalid payment webhook signature.", 401);
  }
}

export async function applyPaymentSuccess(event: PaymentSuccess) {
  await connectToDatabase();
  const session = await mongoose.startSession();
  let duplicate = false;

  try {
    await session.withTransaction(async () => {
      const alreadyProcessed = await PaymentEvent.exists({
        eventId: event.eventId,
      }).session(session);
      if (alreadyProcessed) {
        duplicate = true;
        return;
      }

      const subscription = await Subscription.findById(event.subscriptionId)
        .session(session)
        .exec();
      if (!subscription) {
        throw new HttpError("Subscription was not found.", 404);
      }

      await PaymentEvent.create(
        [{ eventId: event.eventId, subscriptionId: subscription._id }],
        { session },
      );

      if (subscription.status === "pending") {
        const expiresAt = new Date();
        expiresAt.setMonth(expiresAt.getMonth() + 1);
        await Subscription.updateOne(
          { _id: subscription._id, status: "pending" },
          {
            $set: {
              status: "active",
              paymentEventId: event.eventId,
            },
          },
          { session },
        );
        await Provider.updateOne(
          { code: subscription.providerCode },
          { $set: { isActive: true, subscriptionExpiresAt: expiresAt } },
          { session },
        );
      }
    });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      duplicate = Boolean(await PaymentEvent.exists({ eventId: event.eventId }));
      if (!duplicate) throw error;
    } else {
      throw error;
    }
  } finally {
    await session.endSession();
  }

  if (!duplicate) broadcastDashboardUpdate();
  return { processed: !duplicate, duplicate };
}
