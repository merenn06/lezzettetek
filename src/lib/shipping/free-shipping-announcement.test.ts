import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BASE_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  calculateShipping,
  formatFreeShippingAnnouncement,
} from '../shipping';

describe('free shipping announcement', () => {
  it('uses the shared 3.000 TL threshold in the products banner', () => {
    assert.equal(FREE_SHIPPING_THRESHOLD, 3000);
    assert.equal(formatFreeShippingAnnouncement(), '3.000 TL ve Üzeri Kargo Bedava!');
  });

  it('keeps the standard fee below 3.000 TL and waives it at and above the threshold', () => {
    assert.equal(calculateShipping(2999), BASE_SHIPPING_FEE);
    assert.equal(calculateShipping(3000), 0);
    assert.equal(calculateShipping(3001), 0);
  });
});
