import assert from "node:assert/strict";
import test from "node:test";
import { requireTestToolsAccess } from "../src/lib/test-auth";

test("test-tools access requires the dedicated server token", () => {
  const originalToken = process.env.TEST_TOOLS_ACCESS_TOKEN;
  const request = new Request("http://localhost/api/test-tools/health", {
    headers: { "x-test-tools-token": "incorrect-token" },
  });

  try {
    delete process.env.TEST_TOOLS_ACCESS_TOKEN;
    assert.throws(
      () => requireTestToolsAccess(request),
      (error: unknown) => error instanceof Error && "status" in error && error.status === 503,
    );

    process.env.TEST_TOOLS_ACCESS_TOKEN = "a-valid-test-token-with-at-least-24-chars";
    assert.throws(
      () => requireTestToolsAccess(request),
      (error: unknown) => error instanceof Error && "status" in error && error.status === 401,
    );

    const authorizedRequest = new Request("http://localhost/api/test-tools/health", {
      headers: { "x-test-tools-token": process.env.TEST_TOOLS_ACCESS_TOKEN },
    });
    assert.doesNotThrow(() => requireTestToolsAccess(authorizedRequest));
  } finally {
    if (originalToken === undefined) delete process.env.TEST_TOOLS_ACCESS_TOKEN;
    else process.env.TEST_TOOLS_ACCESS_TOKEN = originalToken;
  }
});
