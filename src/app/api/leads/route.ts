import { createAssignedLead } from "@/lib/distribution";
import { errorResponse, readJson } from "@/lib/http";
import { enquirySchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const input = enquirySchema.parse(await readJson(request));
    const result = await createAssignedLead(input);
    return Response.json(
      {
        leadId: result.leadId.toString(),
        assignments: result.assignments,
        message: "Your enquiry has been distributed to the selected providers.",
      },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
