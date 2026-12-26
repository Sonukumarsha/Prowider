import { connectToDatabase } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { requireTestToolsAccess } from "@/lib/test-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    requireTestToolsAccess(request);
    await connectToDatabase();
    return Response.json({
      database: "connected",
      paymentWebhookConfigured: Boolean(process.env.PAYMENT_WEBHOOK_SECRET),
      notificationWebhookConfigured: Boolean(process.env.NOTIFICATION_WEBHOOK_URL),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
