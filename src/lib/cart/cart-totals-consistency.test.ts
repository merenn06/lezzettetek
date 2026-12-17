import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCartOrderTotals } from './use-cart-order-totals';
import { computeOrderTotals } from '../shipping/order-totals';

describe('cart / mini-cart / checkout total consistency', () => {
  it('1195 TL sepet: kargo 100, genel 1295; online alternatif 1259,15', () => {
    const view = buildCartOrderTotals(1195, { percent: 3, maxAmount: null, minCartAmount: 0 });
    assert.equal(view.baseline.shippingFee, 100);
    assert.equal(view.baseline.total, 1295);
    assert.equal(view.online.total, 1259.15);
    assert.equal(view.onlineSavings, 35.85);

    const checkoutCod = computeOrderTotals({
      productSubtotal: 1195,
      paymentMethod: 'kapida',
      isCod: true,
      onlinePaymentDiscount: { percent: 3, maxAmount: null, minCartAmount: 0 },
    });
    assert.equal(checkoutCod.shippingFee, view.baseline.shippingFee);
    assert.equal(checkoutCod.total, view.baseline.total);
  });

  it('1500 TL: kargo 100; iyzico/havale/kapıda aynı (online % kapalı)', () => {
    const view = buildCartOrderTotals(1500, null);
    assert.equal(view.baseline.shippingFee, 100);
    assert.equal(view.baseline.total, 1600);
    assert.equal(view.online.shippingFee, 100);
    assert.equal(view.online.total, 1600);
  });

  it('2500 TL ücretsiz kargo tüm kanallarda', () => {
    const view = buildCartOrderTotals(2500, { percent: 3, maxAmount: null, minCartAmount: 0 });
    assert.equal(view.baseline.shippingFee, 0);
    assert.equal(view.baseline.total, 2500);
    assert.equal(view.online.total, 2425);
  });

  it('2499 TL kargo ücretli, 2501 TL ücretsiz', () => {
    const below = buildCartOrderTotals(2499, { percent: 3, maxAmount: null, minCartAmount: 0 });
    const above = buildCartOrderTotals(2501, { percent: 3, maxAmount: null, minCartAmount: 0 });
    assert.equal(below.baseline.shippingFee, 100);
    assert.equal(above.baseline.shippingFee, 0);
  });
});