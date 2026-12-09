import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sanitizeMetaClientIp } from "./meta-client-ip";

describe("sanitizeMetaClientIp", () => {
  it("public IP kabul edilir", () => {
    const res = sanitizeMetaClientIp("203.0.113.10");
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.ip, "203.0.113.10");
  });

  it("private IP reddedilir ama reason döner", () => {
    const res = sanitizeMetaClientIp("127.0.0.1");
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.reason, "private_or_local");
  });

  it("geçersiz format", () => {
    const res = sanitizeMetaClientIp("not-an-ip");
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.reason, "invalid_format");
  });
});