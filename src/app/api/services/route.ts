import { connectToDatabase } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { Service } from "@/lib/models";

export const runtime = "nodejs";

export async function GET() {
  try {
    await connectToDatabase();
    const services = await Service.find()
      .sort({ code: 1 })
      .select("code name -_id")
      .lean()
      .exec();
    return Response.json({ services });
  } catch (error) {
    return errorResponse(error);
  }
}
