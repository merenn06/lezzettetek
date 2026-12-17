import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BASE_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  calculateShipping,
  formatFreeShippingAnnouncement,
} from '../shipping';

describe('free shipping announcement', () => {
  it('uses the shared 2.500 TL threshold in the products banner', () => {
    assert.equal(FREE_SHIPPING_THRESHOLD, 2500);
    assert.equal(formatFreeShippingAnnouncement(), '2.500 TL VE ÜZERİ KARGO BEDAVA!');
  });

  it('keeps the standard fee below 2.500 TL and waives it at and above the threshold', () => {
    assert.equal(calculateShipping(2499), BASE_SHIPPING_FEE);
    assert.equal(calculateShipping(2500), 0);
    assert.equal(calculateShipping(2501), 0);
  });
});
