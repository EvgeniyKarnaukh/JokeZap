import { test } from "node:test";
import assert from "node:assert/strict";
import { signToken, verifyToken, uuid } from "../lib/security/tokens.ts";
process.env.JOKEZAP_APP_SECRET =
  "test-security-secret-at-least-thirty-two-characters";
test("purpose-bound signed tokens reject tampering, expiry and malformed identifiers", () => {
  const token = signToken({ purpose: "confirmation", id: "example" }, 60);
  assert.equal(verifyToken(token, "confirmation").id, "example");
  assert.equal(verifyToken(token, "unsubscribe"), null);
  assert.equal(verifyToken(token + "tampered", "confirmation"), null);
  assert.equal(
    verifyToken(signToken({ purpose: "confirmation" }, -1), "confirmation"),
    null,
  );
  assert.equal(verifyToken("invalid", "confirmation"), null);
  assert.throws(() => uuid("abc&status=eq.published"));
  assert.equal(
    uuid("00000000-0000-0000-0000-000000000001"),
    "00000000-0000-0000-0000-000000000001",
  );
});
