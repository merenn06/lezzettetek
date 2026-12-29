import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeOrderTotals } from '../shipping/order-totals';
import {
  calculateOnlinePaymentDiscountAmount,
  DEFAULT_ONLINE_PAYMENT_DISCOUNT,
  resolveOnlinePaymentDiscountPercent,
} from './online-discount-math';
import { COUPON_CODE } from '../coupons';

/** Canlı kampanya varsayımı: %3, sınırsız üst sınır */
const UNLIMITED_DISCOUNT = {
  percent: 3,
  maxAmount: null,
  minCartAmount: 0,
};

const CAPPED_100 = {
  percent: 3,
  maxAmount: 100,
  minCartAmount: 0,
};

function iyzico(productSubtotal: number, discount = UNLIMITED_DISCOUNT) {
  return computeOrderTotals({
    productSubtotal,
    paymentMethod: 'iyzico',
    onlinePaymentDiscount: discount,
  });
}

describe('onaylanan online indirim matrisi (sınırsız cap)', () => {
  const cases: Array<{
    subtotal: number;
    discount: number;
    shipping: number;
    total: number;
  }> = [
    { subtotal: 500, discount: 15, shipping: 200, total: 685 },
    { subtotal: 995, discount: 29.85, shipping: 200, total: 1165.15 },
    { subtotal: 1500, discount: 45, shipping: 200, total: 1655 },
    { subtotal: 1990, discount: 59.7, shipping: 200, total: 2130.3 },
    { subtotal: 2795, discount: 83.85, shipping: 200, total: 2911.15 },
    { subtotal: 4995, discount: 149.85, shipping: 0, total: 4845.15 },
    { subtotal: 10_000, discount: 300, shipping: 0, total: 9500 },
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

describe('NULL cap = sınırsız; 0 cap = indirim yok', () => {
  it('yüksek sepette tavan yok (NULL)', () => {
    assert.equal(calculateOnlinePaymentDiscountAmount(50_000, 3, null, 0), 1500);
  });

  it('100 TL cap eski davranış korunur', () => {
    assert.equal(calculateOnlinePaymentDiscountAmount(4995, 3, 100, 0), 100);
    assert.equal(calculateOnlinePaymentDiscountAmount(3334, 3, 100, 0), 100);
  });

  it('max 0 → indirim sıfır (anlam değişmedi)', () => {
    assert.equal(calculateOnlinePaymentDiscountAmount(1990, 3, 0, 0), 0);
    const t = iyzico(1990, CAPPED_100);
    assert.equal(t.onlinePaymentDiscountAmount, 59.7);
    const zeroCap = iyzico(1990, { percent: 3, maxAmount: 0, minCartAmount: 0 });
    assert.equal(zeroCap.onlinePaymentDiscountAmount, 0);
    assert.equal(zeroCap.total, 2190);
  });
});

describe('kargo eşiği indirim öncesi', () => {
  it('2999 → 200 kargo; 3000 ve 3001 → ücretsiz', () => {
    assert.equal(iyzico(2999).shippingFee, 200);
    assert.equal(iyzico(3000).shippingFee, 0);
    assert.equal(iyzico(3001).shippingFee, 0);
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
        onlinePaymentDiscount: UNLIMITED_DISCOUNT,
      });
      assert.equal(t.onlinePaymentDiscountAmount, 0);
      assert.equal(t.total, method === 'kapida' ? 5070 : 4995);
    }
  });

  it('kapıda nakit/kart ayrı — online indirim 0', () => {
    for (const isCod of [true]) {
      const t = computeOrderTotals({
        productSubtotal: 2795,
        paymentMethod: 'kapida',
        isCod,
        onlinePaymentDiscount: UNLIMITED_DISCOUNT,
      });
      assert.equal(t.onlinePaymentDiscountAmount, 0);
      assert.equal(t.total, 3070);
    }
  });
});

describe('kupon + kampanya alt toplamı', () => {
  it('kupon sonrası ürün toplamına %3', () => {
    const t = computeOrderTotals({
      productSubtotal: 2000,
      couponCode: COUPON_CODE,
      paymentMethod: 'iyzico',
      onlinePaymentDiscount: UNLIMITED_DISCOUNT,
    });
    assert.ok(t.onlinePaymentDiscountAmount > 0);
    assert.ok(t.shippingEligibleSubtotal <= 2000);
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

describe('iyzico tahsilat tutarı (kuruş)', () => {
  it('995 senaryosu basket toplamı', () => {
    const t = iyzico(995);
    assert.equal(t.total, 1165.15);
  });
});