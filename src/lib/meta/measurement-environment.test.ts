import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  evaluateServerMetaMeasurementDelivery,
  isBrowserMetaMeasurementHostAllowed,
} from "./measurement-environment";

const ORIGINAL = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL };
});

describe("evaluateServerMetaMeasurementDelivery", () => {
  it("development runtime production env ile engellenir", () => {
    process.env.NODE_ENV = "development";
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.lezzettetek.com";
    process.env.META_MEASUREMENT_MODE = "production";
    const res = evaluateServerMetaMeasurementDelivery();
    assert.equal(res.allowed, false);
    assert.equal(res.reason, "non_production_runtime");
  });

  it("production + allowlisted site URL izin verir", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.lezzettetek.com";
    process.env.META_MEASUREMENT_MODE = "production";
    const res = evaluateServerMetaMeasurementDelivery({
      requestHost: "www.lezzettetek.com",
    });
    assert.equal(res.allowed, true);
  });

  it("localhost site URL production env ile engellenir", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    process.env.META_MEASUREMENT_MODE = "production";
    const res = evaluateServerMetaMeasurementDelivery();
    assert.equal(res.allowed, false);
    assert.equal(res.reason, "local_runtime_with_production_env");
  });

  it("yanlış domain (tek-lezzet) engellenir", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.tek-lezzet.com";
    process.env.META_MEASUREMENT_MODE = "production";
    const res = evaluateServerMetaMeasurementDelivery({
      requestHost: "www.lezzettetek.com",
    });
    assert.equal(res.allowed, false);
    assert.equal(res.reason, "site_url_not_allowlisted");
  });

  it("staging mode kapalı", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "https://lezzettetek.com";
    process.env.META_MEASUREMENT_MODE = "staging";
    const res = evaluateServerMetaMeasurementDelivery();
    assert.equal(res.allowed, false);
    assert.equal(res.reason, "staging_mode");
  });

  it("requestHost yoksa engellenir (localhost prod env kopyası)", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.lezzettetek.com";
    process.env.META_MEASUREMENT_MODE = "production";
    const res = evaluateServerMetaMeasurementDelivery();
    assert.equal(res.allowed, false);
    assert.equal(res.reason, "request_host_required");
  });

  it("requestHost localhost ise engellenir", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.lezzettetek.com";
    process.env.META_MEASUREMENT_MODE = "production";
    const res = evaluateServerMetaMeasurementDelivery({
      requestHost: "localhost:3000",
    });
    assert.equal(res.allowed, false);
    assert.equal(res.reason, "local_runtime_with_production_env");
  });

  it("META_MEASUREMENT_MODE=off allowlist bypass ile bile engellenir", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.lezzettetek.com";
    process.env.META_MEASUREMENT_MODE = "off";
    process.env.META_MEASUREMENT_ALLOWLIST_ENABLED = "false";
    const res = evaluateServerMetaMeasurementDelivery({
      requestHost: "www.lezzettetek.com",
    });
    assert.equal(res.allowed, false);
    assert.equal(res.reason, "measurement_off");
  });
});

describe("isBrowserMetaMeasurementHostAllowed", () => {
  it("production allowlist host true (programatik)", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_META_MEASUREMENT_MODE = "production";
    assert.equal(isBrowserMetaMeasurementHostAllowed("www.lezzettetek.com"), true);
    assert.equal(isBrowserMetaMeasurementHostAllowed("localhost"), false);
  });

  it("NEXT_PUBLIC META_MEASUREMENT_MODE=off allowlist bypass ile pixel engellenir", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_META_MEASUREMENT_MODE = "off";
    process.env.NEXT_PUBLIC_META_MEASUREMENT_ALLOWLIST_ENABLED = "false";
    assert.equal(isBrowserMetaMeasurementHostAllowed("www.lezzettetek.com"), false);
  });
});