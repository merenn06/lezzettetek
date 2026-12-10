import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  outcomeFromInsertError,
  shouldSkipPersistFailedWhenRowExists,
} from "./order-source-attribution-save-logic";

/**
 * persist_failed yarış senaryoları — saf mantık (DB katmanı).
 */
describe("persist_failed çakışma mantığı", () => {
  it("gecikmiş başarılı insert sonrası select → persist_failed atlanır", () => {
    const existingAfterLateInsert = { record_status: "saved" };
    assert.equal(
      shouldSkipPersistFailedWhenRowExists(existingAfterLateInsert),
      true
    );
  });

  it("persist_failed insert PK çakışması → skipped (ezme yok)", () => {
    assert.deepEqual(outcomeFromInsertError({ code: "23505" }), {
      ok: true,
      skipped: true,
    });
  });

  it("satır yokken persist_failed insert hata vermez (null error)", () => {
    assert.deepEqual(outcomeFromInsertError(null), { ok: true });
  });
});