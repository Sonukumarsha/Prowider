import { timingSafeEqual } from "node:crypto";
import { HttpError } from "@/lib/http";

export function requireTestToolsAccess(request: Request): void {
  const configuredToken = process.env.TEST_TOOLS_ACCESS_TOKEN;
  if (
    !configuredToken ||
    configuredToken.length < 24 ||
    configuredToken.startsWith("replace-with-")
  ) {
    throw new HttpError(
      "Test tools are disabled until TEST_TOOLS_ACCESS_TOKEN is configured with at least 24 characters.",
      503,
    );
  }

  const providedToken = request.headers.get("x-test-tools-token") ?? "";
  const expected = Buffer.from(configuredToken);
  const provided = Buffer.from(providedToken);
  if (
    expected.length !== provided.length ||
    !timingSafeEqual(expected, provided)
  ) {
    throw new HttpError("A valid test-tools token is required.", 401);
  }
}
