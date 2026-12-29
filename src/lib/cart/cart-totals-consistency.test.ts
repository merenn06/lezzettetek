import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCartOrderTotals } from './use-cart-order-totals';
import { computeOrderTotals } from '../shipping/order-totals';

describe('cart / mini-cart / checkout total consistency', () => {
  it('1195 TL sepet: kargo 200, genel 1395; online alternatif 1359,15', () => {
    const view = buildCartOrderTotals(1195, { percent: 3, maxAmount: null, minCartAmount: 0 });
    assert.equal(view.baseline.shippingFee, 200);
    assert.equal(view.baseline.total, 1395);
    assert.equal(view.online.total, 1359.15);
    assert.equal(view.onlineSavings, 35.85);

    const checkoutCod = computeOrderTotals({
      productSubtotal: 1195,
      paymentMethod: 'kapida',
      isCod: true,
      onlinePaymentDiscount: { percent: 3, maxAmount: null, minCartAmount: 0 },
    });
    assert.equal(checkoutCod.shippingFee, view.baseline.shippingFee);
    assert.equal(checkoutCod.total, view.baseline.total + 75);
  });

  it('1500 TL: kargo 200; iyzico/havale/kapıda aynı (online % kapalı)', () => {
    const view = buildCartOrderTotals(1500, null);
    assert.equal(view.baseline.shippingFee, 200);
    assert.equal(view.baseline.total, 1700);
    assert.equal(view.online.shippingFee, 200);
    assert.equal(view.online.total, 1700);
  });

  it('3000 TL ücretsiz kargo tüm kanallarda', () => {
    const view = buildCartOrderTotals(3000, { percent: 3, maxAmount: null, minCartAmount: 0 });
    assert.equal(view.baseline.shippingFee, 0);
    assert.equal(view.baseline.total, 3000);
    assert.equal(view.online.total, 2910);
  });

  it('2999 TL kargo ücretli, 3001 TL ücretsiz', () => {
    const below = buildCartOrderTotals(2999, { percent: 3, maxAmount: null, minCartAmount: 0 });
    const above = buildCartOrderTotals(3001, { percent: 3, maxAmount: null, minCartAmount: 0 });
    assert.equal(below.baseline.shippingFee, 200);
    assert.equal(above.baseline.shippingFee, 0);
  });
});