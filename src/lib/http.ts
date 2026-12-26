import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json({ error: error.message }, { status: error.status });
  }

  if (error instanceof ZodError) {
    return Response.json(
      { error: "Please check the submitted fields.", details: error.flatten() },
      { status: 400 },
    );
  }

  if (
    error instanceof Error &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  ) {
    return Response.json(
      { error: "An enquiry for this mobile number and service already exists." },
      { status: 409 },
    );
  }

  if (error instanceof Error) {
    const connectionString = process.env.MONGODB_URI;
    const message = connectionString
      ? error.message.split(connectionString).join("[redacted MongoDB URI]")
      : error.message;
    console.error(`API request failed (${error.name}): ${message}`);
  } else {
    console.error("API request failed with a non-Error value.");
  }
  return Response.json(
    { error: "The request could not be completed. Please try again." },
    { status: 500 },
  );
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError("Request body must be valid JSON.", 400);
  }
}
