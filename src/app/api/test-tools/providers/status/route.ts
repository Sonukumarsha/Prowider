import { connectToDatabase } from "@/lib/db";
import { errorResponse, readJson } from "@/lib/http";
import { Provider } from "@/lib/models";
import { requireTestToolsAccess } from "@/lib/test-auth";
import { providerStatusSchema } from "@/lib/validators";
import { broadcastDashboardUpdate } from "@/lib/realtime";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    requireTestToolsAccess(request);
    const input = providerStatusSchema.parse(await readJson(request));
    await connectToDatabase();
    const provider = await Provider.findOneAndUpdate(
      { code: input.providerCode },
      { $set: { isActive: input.isActive } },
      { new: true },
    ).select("code isActive");
    if (!provider) return Response.json({ error: "Provider was not found." }, { status: 404 });
    broadcastDashboardUpdate();
    return Response.json({ provider });
  } catch (error) {
    return errorResponse(error);
  }
}
