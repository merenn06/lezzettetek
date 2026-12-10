import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  isOrderSourceAttributionAdminReadEnabled,
  isOrderSourceAttributionClientEnabled,
  isOrderSourceAttributionServerEnabled,
} from "./feature-flag";

const ORIGINAL = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL };
});

describe("order source feature flags", () => {
  it("server kapalıyken admin read kapalı", () => {
    delete process.env.ORDER_SOURCE_ATTRIBUTION_ENABLED;
    assert.equal(isOrderSourceAttributionServerEnabled(), false);
    assert.equal(isOrderSourceAttributionAdminReadEnabled(), false);
  });

  it("NEXT_PUBLIC kapalı → client kapalı", () => {
    delete process.env.NEXT_PUBLIC_ORDER_SOURCE_ATTRIBUTION_ENABLED;
    assert.equal(isOrderSourceAttributionClientEnabled(), false);
  });
});