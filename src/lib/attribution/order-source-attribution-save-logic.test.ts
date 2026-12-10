import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isAbortError,
  outcomeFromInsertError,
  shouldSkipPersistFailedWhenRowExists,
} from "./order-source-attribution-save-logic";

describe("outcomeFromInsertError", () => {
  it("başarılı insert", () => {
    assert.deepEqual(outcomeFromInsertError(null), { ok: true });
  });

  it("PK çakışması skipped", () => {
    assert.deepEqual(outcomeFromInsertError({ code: "23505" }), {
      ok: true,
      skipped: true,
    });
  });

  it("DB hatası", () => {
    assert.deepEqual(outcomeFromInsertError({ code: "XX000" }), { ok: false });
  });
});

describe("shouldSkipPersistFailedWhenRowExists", () => {
  it("satır yoksa persist_failed denenebilir", () => {
    assert.equal(shouldSkipPersistFailedWhenRowExists(null), false);
  });

  it("saved satır varken persist_failed atlanır", () => {
    assert.equal(
      shouldSkipPersistFailedWhenRowExists({ record_status: "saved" }),
      true
    );
  });

  it("mevcut persist_failed tekrar yazılmaz", () => {
    assert.equal(
      shouldSkipPersistFailedWhenRowExists({ record_status: "persist_failed" }),
      true
    );
  });
});

describe("isAbortError", () => {
  it("AbortError adı", () => {
    assert.equal(isAbortError({ name: "AbortError" }, false), true);
  });

  it("signal aborted", () => {
    assert.equal(isAbortError(new Error("x"), true), true);
  });
});