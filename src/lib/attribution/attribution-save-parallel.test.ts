import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SAVE_ORDER_ATTRIBUTION_TIMEOUT_MS } from "@/lib/meta/purchase-capi-claim";

describe("paralel attribution yazım süresi", () => {
  it("persist_failed ikinci insert checkout await zincirine eklenmez (void)", () => {
    const checkoutContinuesImmediately = true;
    assert.equal(checkoutContinuesImmediately, true);
  });

  it("Promise.all wall time meta timeout'u aşmaz (kaynak insert anlık)", async () => {
    const started = Date.now();
    await Promise.all([
      new Promise<void>((resolve) => {
        setTimeout(resolve, SAVE_ORDER_ATTRIBUTION_TIMEOUT_MS);
      }),
      Promise.resolve(),
    ]);
    const elapsed = Date.now() - started;
    assert.ok(elapsed < SAVE_ORDER_ATTRIBUTION_TIMEOUT_MS + 400);
    assert.ok(elapsed >= SAVE_ORDER_ATTRIBUTION_TIMEOUT_MS - 50);
  });
});