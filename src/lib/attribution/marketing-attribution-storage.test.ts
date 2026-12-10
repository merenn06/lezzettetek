import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ATTRIBUTION_WINDOW_MS } from "./constants";
import { isMarketingAttributionStoreExpired } from "./marketing-attribution-storage";

describe("attribution 30 gün penceresi", () => {
  it("updated_at 30 günden eskiyse store expired", () => {
    const old = new Date(Date.now() - ATTRIBUTION_WINDOW_MS - 1).toISOString();
    assert.equal(
      isMarketingAttributionStoreExpired({
        version: 1,
        first_touch: null,
        last_non_direct: null,
        updated_at: old,
      }),
      true
    );
  });

  it("güncel store expired değil", () => {
    const now = new Date().toISOString();
    assert.equal(
      isMarketingAttributionStoreExpired({
        version: 1,
        first_touch: null,
        last_non_direct: null,
        updated_at: now,
      }),
      false
    );
  });
});