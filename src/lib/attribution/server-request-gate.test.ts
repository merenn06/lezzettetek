import assert from "node:assert/strict";
import { describe, it, afterEach } from "node:test";
import { isOrderSourceAttributionServerRequestAllowed } from "./server-request-gate";

const ORIGINAL = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL };
});

describe("isOrderSourceAttributionServerRequestAllowed", () => {
  it("production www.lezzettetek.com izinli", () => {
    process.env.NODE_ENV = "production";
    const req = new Request("https://www.lezzettetek.com/api/orders", {
      headers: { host: "www.lezzettetek.com" },
    });
    assert.equal(isOrderSourceAttributionServerRequestAllowed(req), true);
  });

  it("production localhost reddedilir", () => {
    process.env.NODE_ENV = "production";
    const req = new Request("http://localhost:3000/api/orders", {
      headers: { host: "localhost:3000" },
    });
    assert.equal(isOrderSourceAttributionServerRequestAllowed(req), false);
  });

  it("development localhost kabul (host gate kapalı)", () => {
    process.env.NODE_ENV = "development";
    const req = new Request("http://localhost:3000/api/orders", {
      headers: { host: "localhost:3000" },
    });
    assert.equal(isOrderSourceAttributionServerRequestAllowed(req), true);
  });
});