import { applyPaymentSuccess, validatePaymentSignature } from "@/lib/payment";
import { errorResponse } from "@/lib/http";
import { paymentSuccessSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    validatePaymentSignature(rawBody, request.headers.get("x-payment-signature"));

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }
    const event = paymentSuccessSchema.parse(body);
    const result = await applyPaymentSuccess(event);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
