import { connectToDatabase } from "@/lib/db";
import { errorResponse, HttpError, readJson } from "@/lib/http";
import { Provider, Subscription } from "@/lib/models";
import { subscribeSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const input = subscribeSchema.parse(await readJson(request));
    await connectToDatabase();
    const providerExists = await Provider.exists({ code: input.providerCode });
    if (!providerExists) throw new HttpError("Provider was not found.", 404);

    let subscription;
    try {
      subscription = await Subscription.findOneAndUpdate(
        { idempotencyKey: input.idempotencyKey },
        {
          $setOnInsert: {
            providerCode: input.providerCode,
            plan: input.plan,
            amountMinor: 29900,
            currency: "INR",
            idempotencyKey: input.idempotencyKey,
            status: "pending",
          },
        },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      ).exec();
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        (error as { code?: number }).code === 11000
      ) {
        subscription = await Subscription.findOne({
          idempotencyKey: input.idempotencyKey,
        }).exec();
        if (!subscription) throw error;
      } else {
        throw error;
      }
    }

    if (
      subscription.providerCode !== input.providerCode ||
      subscription.plan !== input.plan
    ) {
      throw new HttpError("This idempotency key belongs to another subscription.", 409);
    }

    return Response.json(
      {
        subscriptionId: subscription._id.toString(),
        status: subscription.status,
        amountMinor: subscription.amountMinor,
        currency: subscription.currency,
        simulatedPayment: true,
      },
      { status: subscription.isNew ? 201 : 200 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
