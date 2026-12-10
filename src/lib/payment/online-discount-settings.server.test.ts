import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_ONLINE_PAYMENT_DISCOUNT } from './online-discount-math';
import { parseMaxDiscountAmountFromDb } from './online-discount-settings.server';

describe('parseMaxDiscountAmountFromDb', () => {
  it('NULL = sınırsız', () => {
    assert.equal(parseMaxDiscountAmountFromDb(null), null);
  });

  it('undefined → varsayılan cap (kolon yok)', () => {
    assert.equal(
      parseMaxDiscountAmountFromDb(undefined),
      DEFAULT_ONLINE_PAYMENT_DISCOUNT.maxDiscountAmount
    );
  });

  it('sayı korunur', () => {
    assert.equal(parseMaxDiscountAmountFromDb(100), 100);
    assert.equal(parseMaxDiscountAmountFromDb('250'), 250);
  });

  it('NULL asla 100 varsayımına dönmez', () => {
    assert.notEqual(parseMaxDiscountAmountFromDb(null), 100);
  });
});