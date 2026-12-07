import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BASE_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  calculateShipping,
  remainingForFreeShipping,
} from '../shipping';
import { computeOrderTotals } from './order-totals';
import { buildCartOrderTotals } from '../cart/use-cart-order-totals';
import { computeIyzicoCheckoutTotals } from '../payment/iyzico-order-total';
import { DEFAULT_ONLINE_PAYMENT_DISCOUNT } from '../payment/online-discount-settings';
import { buildWhatsappCartMessage } from '../whatsapp/cart-message';

const ONLINE_OFF = 0;

function totalsAt(productSubtotal: number, paymentMethod: 'iyzico' | 'havale' | 'kapida') {
  return computeOrderTotals({
    productSubtotal,
    paymentMethod,
    isCod: paymentMethod === 'kapida',
    onlinePaymentDiscountPercent: ONLINE_OFF,
  });
}

describe('retail shipping policy matrix', () => {
  const cases: Array<{ subtotal: number; shipping: number; total: number }> = [
    { subtotal: 0, shipping: 0, total: 0 },
    { subtotal: 325, shipping: 100, total: 425 },
    { subtotal: 995, shipping: 100, total: 1095 },
    { subtotal: 1500, shipping: 100, total: 1600 },
    { subtotal: 1989, shipping: 100, total: 2089 },
    { subtotal: 1989.99, shipping: 100, total: 2089.99 },
    { subtotal: 1990, shipping: 0, total: 1990 },
    { subtotal: 1990.01, shipping: 0, total: 1990.01 },
  ];

  for (const { subtotal, shipping, total } of cases) {
    it(`${subtotal} TL ürün → ${shipping} TL kargo, ${total} TL sipariş`, () => {
      assert.equal(calculateShipping(subtotal), shipping);
      const t = computeOrderTotals({ productSubtotal: subtotal });
      assert.equal(t.shippingFee, shipping);
      assert.equal(t.total, total);
    });
  }

  it('2×995 TL kampanya paketi → ücretsiz kargo', () => {
    const subtotal = 995 * 2;
    assert.equal(subtotal, FREE_SHIPPING_THRESHOLD);
    assert.equal(calculateShipping(subtotal), 0);
    assert.equal(computeOrderTotals({ productSubtotal: subtotal }).total, 1990);
  });

  it('progress helpers at representative amounts', () => {
    assert.equal(remainingForFreeShipping(995), 995);
    assert.equal(remainingForFreeShipping(1500), 490);
    assert.equal(remainingForFreeShipping(1990), 0);
  });
});

describe('payment methods share shipping (online teşvik kapalı)', () => {
  it('325 TL: iyzico, havale, kapıda aynı kargo ve toplam', () => {
    const iyzico = totalsAt(325, 'iyzico');
    const havale = totalsAt(325, 'havale');
    const kapida = totalsAt(325, 'kapida');
    for (const t of [iyzico, havale, kapida]) {
      assert.equal(t.shippingFee, BASE_SHIPPING_FEE);
      assert.equal(t.total, 425);
      assert.equal(t.onlinePaymentDiscountAmount, 0);
    }
  });

  it('1990 TL: tüm yöntemlerde ücretsiz kargo', () => {
    for (const method of ['iyzico', 'havale', 'kapida'] as const) {
      const t = totalsAt(1990, method);
      assert.equal(t.shippingFee, 0);
      assert.equal(t.total, 1990);
    }
  });
});

describe('mixed cart composition', () => {
  it('ürün + kutu toplamı tek kargo satırı (alt eşik)', () => {
    const productSubtotal = 400;
    const boxSubtotal = 500;
    const t = computeOrderTotals({ productSubtotal: productSubtotal + boxSubtotal });
    assert.equal(t.shippingFee, 100);
    assert.equal(t.total, 1000);
  });

  it('ürün + kutu toplamı ücretsiz kargo (üst eşik)', () => {
    const t = computeOrderTotals({ productSubtotal: 1200 + 850 });
    assert.equal(t.shippingFee, 0);
    assert.equal(t.total, 2050);
  });

  it('yalnızca kutu — eşik altı', () => {
    const t = computeOrderTotals({ productSubtotal: 541.21 });
    assert.equal(t.shippingFee, 100);
  });
});

describe('free shipping lost when item removed', () => {
  it('1990 → 995 after removal charges shipping again', () => {
    const before = computeOrderTotals({ productSubtotal: 1990 });
    assert.equal(before.shippingFee, 0);

    const after = computeOrderTotals({ productSubtotal: 995 });
    assert.equal(after.shippingFee, 100);
    assert.equal(after.total, 1095);
  });
});

describe('client cannot lower shipping via spoofed subtotal', () => {
  it('attacker subtotal ignored when server uses trusted DB amount', () => {
    const trustedSubtotal = 1990;
    const spoofedSubtotal = 1;

    const trusted = computeOrderTotals({ productSubtotal: trustedSubtotal });
    const spoofed = computeOrderTotals({ productSubtotal: spoofedSubtotal });

    assert.equal(trusted.shippingFee, 0);
    assert.equal(spoofed.shippingFee, 100);
    assert.notEqual(trusted.total, spoofed.total);
  });
});

describe('Yurtiçi kapıda tahsilat (orders.total_price)', () => {
  it('995 kampanya + taze + özel kutu — online indirim yok, ücretsiz kargo', () => {
    const productSubtotal = 995 + 500 + 569.7;
    const t = computeOrderTotals({
      productSubtotal,
      paymentMethod: 'kapida',
      isCod: true,
      onlinePaymentDiscountPercent: 0,
    });
    assert.equal(t.shippingFee, 0);
    assert.equal(t.total, 2064.7);
  });

  it('alt eşik karışık sepet + 100 TL kargo', () => {
    const t = computeOrderTotals({
      productSubtotal: 325 + 400,
      paymentMethod: 'kapida',
      isCod: true,
    });
    assert.equal(t.shippingFee, 100);
    assert.equal(t.total, 825);
  });
});

describe('iyzico payable matches stored order total', () => {
  it('1500 TL retail + kapalı online indirim', () => {
    const productSubtotal = 1500;
    const totals = computeIyzicoCheckoutTotals({
      productSubtotal,
      order: { payment_method: 'iyzico', total_price: 1600 },
      onlineSettings: DEFAULT_ONLINE_PAYMENT_DISCOUNT,
    });
    assert.equal(totals.shippingFee, 100);
    assert.equal(totals.total, 1600);
  });
});

describe('whatsapp cart message totals', () => {
  it('995 TL sepet: 100 TL kargo satırı', () => {
    const text = buildWhatsappCartMessage({
      items: [{ name: '995 Paket', quantity: 1, unitPrice: 995 }],
      customBoxes: [],
    });
    assert.match(text, /1.095,00 TL/);
    assert.match(text, /Kargo: 100,00 TL/);
  });

  it('2×995 kampanya: ücretsiz kargo', () => {
    const text = buildWhatsappCartMessage({
      items: [{ name: '995 Paket', quantity: 2, unitPrice: 995 }],
      customBoxes: [],
    });
    assert.match(text, /Kargo: Ücretsiz/);
    assert.match(text, /1.990,00 TL/);
  });
});

describe('cart UI totals helper', () => {
  it('boş sepet önizlemesi kargo göstermez (0)', () => {
    const view = buildCartOrderTotals(0, null);
    assert.equal(view.baseline.shippingFee, 0);
    assert.equal(view.baseline.total, 0);
  });
});