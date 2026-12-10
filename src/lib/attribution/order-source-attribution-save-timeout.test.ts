import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isAbortError,
  outcomeFromInsertError,
  type OrderSourceInsertOutcome,
} from "./order-source-attribution-save-logic";
import { ORDER_SOURCE_ATTRIBUTION_SAVE_TIMEOUT_MS } from "./order-source-attribution-db";

/** Üretimdeki saveOrderSourceAttributionWithTimeout ile aynı kontrol akışı. */
async function boundedInsert(
  insert: (signal: AbortSignal) => Promise<{ error: { code?: string } | null }>,
  timeoutMs: number
): Promise<OrderSourceInsertOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const { error } = await insert(controller.signal);
    return outcomeFromInsertError(error);
  } catch (err) {
    if (controller.signal.aborted || isAbortError(err, true)) {
      return { ok: false, timedOut: true };
    }
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

describe("order source bounded insert (AbortSignal)", () => {
  it("hızlı başarılı kayıt", async () => {
    const result = await boundedInsert(async () => ({ error: null }), 800);
    assert.equal(result.ok, true);
    assert.equal(result.timedOut, undefined);
  });

  it("timeout — yavaş insert iptal edilir", async () => {
    const started = Date.now();
    const result = await boundedInsert(
      (signal) =>
        new Promise((resolve, reject) => {
          const onAbort = () => {
            const err = new Error("aborted");
            err.name = "AbortError";
            reject(err);
          };
          signal.addEventListener("abort", onAbort);
          setTimeout(() => {
            signal.removeEventListener("abort", onAbort);
            resolve({ error: null });
          }, 5_000);
        }),
      80
    );
    const elapsed = Date.now() - started;
    assert.equal(result.ok, false);
    assert.equal(result.timedOut, true);
    assert.ok(elapsed < 500);
  });

  it("insert DB hatası", async () => {
    const result = await boundedInsert(
      async () => ({ error: { code: "42501" } }),
      800
    );
    assert.deepEqual(result, { ok: false });
  });

  it("PK çakışması (gecikmiş insert) skipped", async () => {
    const result = await boundedInsert(
      async () => ({ error: { code: "23505" } }),
      800
    );
    assert.deepEqual(result, { ok: true, skipped: true });
  });

  it("production timeout sabiti 800 ms", () => {
    assert.equal(ORDER_SOURCE_ATTRIBUTION_SAVE_TIMEOUT_MS, 800);
  });
});