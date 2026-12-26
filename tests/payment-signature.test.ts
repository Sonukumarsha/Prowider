import assert from "node:assert/strict";
import test from "node:test";
import { signPaymentPayload, validatePaymentSignature } from "../src/lib/payment";

test("payment webhook validates the exact raw-body HMAC", () => {
  const originalSecret = process.env.PAYMENT_WEBHOOK_SECRET;
  const secret = "test-secret-with-at-least-24-characters";
  const body = JSON.stringify({ eventId: "evt-12345678", subscriptionId: "507f1f77bcf86cd799439011" });
  process.env.PAYMENT_WEBHOOK_SECRET = secret;

  try {
    const signature = signPaymentPayload(body, secret);
    assert.doesNotThrow(() => validatePaymentSignature(body, signature));
    assert.throws(
      () => validatePaymentSignature(`${body} `, signature),
      (error: unknown) => error instanceof Error && "status" in error && error.status === 401,
    );
    assert.throws(
      () => validatePaymentSignature(body, `${signature}zz`),
      (error: unknown) => error instanceof Error && "status" in error && error.status === 401,
    );
  } finally {
    if (originalSecret === undefined) delete process.env.PAYMENT_WEBHOOK_SECRET;
    else process.env.PAYMENT_WEBHOOK_SECRET = originalSecret;
  }
});
