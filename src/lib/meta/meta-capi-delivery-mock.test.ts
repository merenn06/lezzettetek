import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { sendMetaCapiEvent } from "./capi";
import { META_EVENT_NAMES } from "./constants";
import { sendMetaPurchaseCapi } from "./purchase";
import { sendOrderPurchaseCapi } from "./send-order-purchase-capi";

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

  it("sendMetaPurchaseCapi requestHost olmadan → fetch çağrılmaz", async () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.lezzettetek.com";
    process.env.META_MEASUREMENT_MODE = "production";
    process.env.META_MEASUREMENT_ALLOWED_HOSTS = "lezzettetek.com,www.lezzettetek.com";
    process.env.META_PIXEL_ID = "934965809358416";
    process.env.META_CAPI_ACCESS_TOKEN = "test-token-placeholder";
    process.env.META_CAPI_ENABLED = "true";

    const ok = await sendMetaPurchaseCapi(
      { id: "order-mock-no-host", total_price: 100, phone: "+905321234567" },
      [{ product_id: "sku-1", quantity: 1, unit_price: 100 }],
      { eventSourceUrl: "https://www.lezzettetek.com/tesekkurler" }
    );

    assert.equal(ok, true);
  });

  it("sendOrderPurchaseCapi requestHost olmadan → Meta Purchase atlanır", async () => {
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.lezzettetek.com";
    process.env.META_MEASUREMENT_MODE = "production";
    process.env.META_MEASUREMENT_ALLOWED_HOSTS = "lezzettetek.com,www.lezzettetek.com";
    process.env.META_PIXEL_ID = "934965809358416";
    process.env.META_CAPI_ACCESS_TOKEN = "test-token-placeholder";
    process.env.META_CAPI_ENABLED = "true";

    await sendOrderPurchaseCapi({
      order: { id: "00000000-0000-0000-0000-000000000099", total_price: 50 },
      items: [{ product_id: "p1", quantity: 1, unit_price: 50 }],
      snapshot: {
        consentGranted: true,
        fbp: "fb.1.1.1",
        eventSourceUrl: "https://www.lezzettetek.com/checkout",
      },
      requireDbClaim: false,
    });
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