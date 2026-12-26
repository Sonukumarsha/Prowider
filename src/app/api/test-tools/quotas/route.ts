import { connectToDatabase } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { Provider } from "@/lib/models";
import { requireTestToolsAccess } from "@/lib/test-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    requireTestToolsAccess(request);
    await connectToDatabase();
    const currentMonth = new Date().toISOString().slice(0, 7);
    const now = new Date();
    const providers = await Provider.find()
      .sort({ code: 1 })
      .select("code name isActive monthlyQuota quotaMonth monthlyLeadCount")
      .lean()
      .exec();
    return Response.json({
      providers: providers.map((provider) => ({
        ...provider,
        isActive:
          provider.isActive &&
          (!provider.subscriptionExpiresAt || provider.subscriptionExpiresAt > now),
        monthlyLeadCount:
          provider.quotaMonth === currentMonth ? provider.monthlyLeadCount : 0,
        quotaMonth: currentMonth,
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
