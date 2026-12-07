import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeOrderTotals } from '../shipping/order-totals';
import {
  calculateOnlinePaymentDiscountAmount,
  DEFAULT_ONLINE_PAYMENT_DISCOUNT,
  resolveOnlinePaymentDiscountPercent,
} from './online-discount-settings';

const DISCOUNT = {
  percent: 3,
  maxAmount: 100,
  minCartAmount: 0,
};

function iyzico(productSubtotal: number) {
  return computeOrderTotals({
    productSubtotal,
    paymentMethod: 'iyzico',
    onlinePaymentDiscount: DISCOUNT,
  });
}

describe('onaylanan online indirim matrisi', () => {
  const cases: Array<{
    subtotal: number;
    discount: number;
    shipping: number;
    total: number;
  }> = [
    { subtotal: 500, discount: 15, shipping: 100, total: 585 },
    { subtotal: 995, discount: 29.85, shipping: 100, total: 1065.15 },
    { subtotal: 1500, discount: 45, shipping: 100, total: 1555 },
    { subtotal: 1990, discount: 59.7, shipping: 0, total: 1930.3 },
    { subtotal: 2795, discount: 83.85, shipping: 0, total: 2711.15 },
    { subtotal: 4995, discount: 100, shipping: 0, total: 4895 },
  ];

  for (const c of cases) {
    it(`${c.subtotal} TL → indirim ${c.discount}, kargo ${c.shipping}, toplam ${c.total}`, () => {
      const t = iyzico(c.subtotal);
      assert.equal(t.onlinePaymentDiscountAmount, c.discount);
      assert.equal(t.shippingFee, c.shipping);
      assert.equal(t.total, c.total);
    });
  }
});

describe('100 TL cap sınırı', () => {
  it('3333,33 TL altında %3', () => {
    const amt = calculateOnlinePaymentDiscountAmount(3333, 3, 100, 0);
    assert.equal(amt, 99.99);
  });

  it('3334 TL ve üzeri cap 100', () => {
    assert.equal(calculateOnlinePaymentDiscountAmount(3334, 3, 100, 0), 100);
    assert.equal(calculateOnlinePaymentDiscountAmount(10000, 3, 100, 0), 100);
  });
});

describe('kargo eşiği indirim öncesi', () => {
  it('1989,99 → 100 kargo; 1990 → ücretsiz', () => {
    const a = iyzico(1989.99);
    assert.equal(a.shippingFee, 100);
    const b = iyzico(1990);
    assert.equal(b.shippingFee, 0);
  });
});

describe('boş sepet ve diğer ödeme yöntemleri', () => {
  it('0 TL sepette indirim yok', () => {
    const t = iyzico(0);
    assert.equal(t.onlinePaymentDiscountAmount, 0);
    assert.equal(t.total, 0);
  });

  it('havale ve kapıda indirim sızmaz', () => {
    for (const method of ['havale', 'kapida'] as const) {
      const t = computeOrderTotals({
        productSubtotal: 4995,
        paymentMethod: method,
        isCod: method === 'kapida',
        onlinePaymentDiscount: DISCOUNT,
      });
      assert.equal(t.onlinePaymentDiscountAmount, 0);
      assert.equal(t.total, 4995);
    }
  });
});

describe('canlı kapalıyken sunucu indirim uygulanmaz', () => {
  it('resolveOnlinePaymentDiscountPercent iyzico için 0 (preview kapalı simülasyon)', () => {
    const prevPreview = process.env.ONLINE_PAYMENT_DISCOUNT_PREVIEW;
    const prevPublic = process.env.NEXT_PUBLIC_ONLINE_PAYMENT_DISCOUNT_PREVIEW;
    delete process.env.ONLINE_PAYMENT_DISCOUNT_PREVIEW;
    delete process.env.NEXT_PUBLIC_ONLINE_PAYMENT_DISCOUNT_PREVIEW;

    const pct = resolveOnlinePaymentDiscountPercent('iyzico', {
      ...DEFAULT_ONLINE_PAYMENT_DISCOUNT,
      isEnabled: true,
      liveActivated: false,
    });
    assert.equal(pct, 0);

    if (prevPreview !== undefined) process.env.ONLINE_PAYMENT_DISCOUNT_PREVIEW = prevPreview;
    if (prevPublic !== undefined) {
      process.env.NEXT_PUBLIC_ONLINE_PAYMENT_DISCOUNT_PREVIEW = prevPublic;
    }
  });
});

describe('kargo çift uygulanmaz', () => {
  it('total = subtotal - discount + shipping', () => {
    const t = iyzico(1500);
    assert.equal(t.total, t.shippingEligibleSubtotal - t.onlinePaymentDiscountAmount + t.shippingFee);
  });
});