import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { sendMetaCapiEvent } from "./capi";
import { META_EVENT_NAMES } from "./constants";

const ORIGINAL_ENV = { ...process.env };
const ORIGINAL_FETCH = global.fetch;

describe("sendMetaCapiEvent delivery gate (mock, no Meta API)", () => {
  beforeEach(() => {
    global.fetch = async () => {
      throw new Error("fetch should not be called when delivery is blocked");
    };
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    global.fetch = ORIGINAL_FETCH;
  });

  it("localhost site URL + production NODE_ENV → skipped, fetch çağrılmaz", async () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    process.env.META_MEASUREMENT_MODE = "production";
    process.env.META_PIXEL_ID = "934965809358416";
    process.env.META_CAPI_ACCESS_TOKEN = "test-token-placeholder";
    process.env.META_CAPI_ENABLED = "true";

    const result = await sendMetaCapiEvent({
      eventName: META_EVENT_NAMES.PAGE_VIEW,
      eventId: "pageview_mock_test",
      eventSourceUrl: "https://www.lezzettetek.com/",
      deliveryContext: { requestHost: "www.lezzettetek.com" },
    });

    assert.equal(result.ok, true);
    assert.equal(result.skipped, true);
    assert.equal(result.reason, "local_runtime_with_production_env");
  });

  it("META_MEASUREMENT_MODE=off → skipped", async () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.lezzettetek.com";
    process.env.META_MEASUREMENT_MODE = "off";
    process.env.META_PIXEL_ID = "934965809358416";
    process.env.META_CAPI_ACCESS_TOKEN = "test-token-placeholder";
    process.env.META_CAPI_ENABLED = "true";

    const result = await sendMetaCapiEvent({
      eventName: META_EVENT_NAMES.PURCHASE,
      eventId: "purchase_mock_off",
    });

    assert.equal(result.skipped, true);
    assert.equal(result.reason, "measurement_off");
  });
});