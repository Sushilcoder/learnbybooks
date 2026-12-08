import assert from "node:assert/strict";
import { test } from "node:test";

process.env.DATABASE_URL = "postgres://test:test@localhost/test";
process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";

const { requireRole } = await import("../src/security.js");

test("role middleware allows a matching role", () => {
  const req = { user: { role: "admin" } };
  let continued = false;
  const res = { status() { throw new Error("Unexpected denial"); } };

  requireRole("admin")(req, res, () => { continued = true; });

  assert.equal(continued, true);
});

test("role middleware rejects a different role", () => {
  const req = { user: { role: "student" } };
  let statusCode;
  let responseBody;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
    },
  };
  let continued = false;

  requireRole("admin")(req, res, () => { continued = true; });

  assert.equal(statusCode, 403);
  assert.equal(responseBody.error, "You do not have permission to perform this action.");
  assert.equal(continued, false);
});
