import { timingSafeEqual } from "node:crypto";
import { errorResponse, HttpError } from "@/lib/http";
import { retryDueNotifications } from "@/lib/notifications";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const expectedToken = globalThis.notificationWorkerToken;
    const suppliedToken = request.headers.get("x-notification-worker-token") ?? "";
    if (!expectedToken) {
      throw new HttpError("The notification worker is unavailable.", 503);
    }

    const expected = Buffer.from(expectedToken);
    const supplied = Buffer.from(suppliedToken);
    if (
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected)
    ) {
      throw new HttpError("Unauthorized notification worker request.", 401);
    }

    return Response.json(await retryDueNotifications(100));
  } catch (error) {
    return errorResponse(error);
  }
}
