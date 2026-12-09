import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  normalizeMetaCity,
  normalizeMetaCountry,
  normalizeMetaPhone,
} from "./meta-customer-data-normalize";

describe("normalizeMetaPhone", () => {
  it("TR mobil: 0532 ile başlayan numara 90 ile normalize edilir", () => {
    assert.equal(normalizeMetaPhone("0532 123 45 67"), "905321234567");
  });

  it("TR: 10 hane alan kodu olmadan 90 eklenir", () => {
    assert.equal(normalizeMetaPhone("5321234567"), "905321234567");
  });

  it("TR: +90 formatı korunur", () => {
    assert.equal(normalizeMetaPhone("+90 532 123 45 67"), "905321234567");
  });

  it("US numarası bozulmaz", () => {
    assert.equal(normalizeMetaPhone("+1 (650) 555-1212"), "16505551212");
  });

  it("geçersiz kısa değer gönderilmez", () => {
    assert.equal(normalizeMetaPhone("12345"), null);
    assert.equal(normalizeMetaPhone(""), null);
  });
});

describe("normalizeMetaCity", () => {
  it("şehir adı boşluksuz küçük harf", () => {
    assert.equal(normalizeMetaCity("İstanbul"), "istanbul");
    assert.equal(normalizeMetaCity("  Ankara  "), "ankara");
  });
});

describe("normalizeMetaCountry", () => {
  it("tr lowercase", () => {
    assert.equal(normalizeMetaCountry("TR"), "tr");
    assert.equal(normalizeMetaCountry(null, "tr"), "tr");
  });
});