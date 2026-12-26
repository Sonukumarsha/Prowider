import { errorResponse } from "@/lib/http";
import { retryDueNotifications } from "@/lib/notifications";
import { requireTestToolsAccess } from "@/lib/test-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    requireTestToolsAccess(request);
    const result = await retryDueNotifications(100);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
