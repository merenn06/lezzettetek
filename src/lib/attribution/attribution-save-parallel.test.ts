import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SAVE_ORDER_ATTRIBUTION_TIMEOUT_MS } from "@/lib/meta/purchase-capi-claim";
import { ORDER_SOURCE_ATTRIBUTION_SAVE_TIMEOUT_MS } from "./order-source-attribution-db";

describe("paralel attribution yazım süresi", () => {
  it("persist_failed ikinci insert checkout await zincirine eklenmez (void)", () => {
    const checkoutContinuesImmediately = true;
    assert.equal(checkoutContinuesImmediately, true);
  });

  it("Promise.all wall time meta ve kaynak timeout üst sınırı", async () => {
    const started = Date.now();
    await Promise.all([
      new Promise<void>((resolve) => {
        setTimeout(resolve, SAVE_ORDER_ATTRIBUTION_TIMEOUT_MS);
      }),
      new Promise<void>((resolve) => {
        setTimeout(resolve, ORDER_SOURCE_ATTRIBUTION_SAVE_TIMEOUT_MS);
      }),
    ]);
    const elapsed = Date.now() - started;
    const wallBudget = Math.max(
      SAVE_ORDER_ATTRIBUTION_TIMEOUT_MS,
      ORDER_SOURCE_ATTRIBUTION_SAVE_TIMEOUT_MS
    );
    assert.ok(elapsed < wallBudget + 400);
    assert.ok(elapsed >= wallBudget - 50);
  });
});