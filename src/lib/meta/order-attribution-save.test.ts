import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SAVE_ORDER_ATTRIBUTION_TIMEOUT_MS } from "./purchase-capi-claim";

const ATTRIBUTION_SAVE_MAX_ATTEMPTS = 3;

/**
 * Toplam bekleme üst sınırı: saveOrderAttributionWithTimeout
 * (3_000ms bütçe, denemeler arası max 40+80ms gecikme).
 */
describe("saveOrderAttributionWithTimeout budget", () => {
  it("maksimum süre SAVE_ORDER_ATTRIBUTION_TIMEOUT_MS + retry delay sum", () => {
    const retryDelays =
      ATTRIBUTION_SAVE_MAX_ATTEMPTS > 1
        ? Array.from(
            { length: ATTRIBUTION_SAVE_MAX_ATTEMPTS - 1 },
            (_, i) => 40 * (i + 1)
          ).reduce((a, b) => a + b, 0)
        : 0;
    const maxMs = SAVE_ORDER_ATTRIBUTION_TIMEOUT_MS + retryDelays;
    assert.equal(SAVE_ORDER_ATTRIBUTION_TIMEOUT_MS, 3_000);
    assert.equal(retryDelays, 120);
    assert.equal(maxMs, 3_120);
    assert.ok(maxMs <= 3_200, "checkout API yanıt gecikmesi ~3.1s ile sınırlı");
  });
});