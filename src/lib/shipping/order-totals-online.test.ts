import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeOrderTotals } from './order-totals';
import { calculateShipping } from '../shipping';

describe('online payment discount (iyzico)', () => {
  const PCT = 3;

  it('1195 TL ürün + online = 1159,15 + 100 kargo', () => {
    const t = computeOrderTotals({
      productSubtotal: 1195,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.onlinePaymentDiscountAmount, 35.85);
    assert.equal(t.shippingFee, 100);
    assert.equal(calculateShipping(t.shippingEligibleSubtotal), 100);
    assert.equal(t.total, 1259.15);
  });

  it('1990 TL ürün + online = 2030,30 ve 100 TL kargo', () => {
    const t = computeOrderTotals({
      productSubtotal: 1990,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.shippingFee, 100);
    assert.equal(t.onlinePaymentDiscountAmount, 59.7);
    assert.equal(t.total, 2030.3);
  });

  it('2500 TL ürün + online = 2425 ve ücretsiz kargo', () => {
    const t = computeOrderTotals({
      productSubtotal: 2500,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.shippingFee, 0);
    assert.equal(t.onlinePaymentDiscountAmount, 75);
    assert.equal(t.total, 2425);
  });

  it('2499, 2500 ve 2501 TL kargo sınırı online indirimden bağımsız', () => {
    assert.equal(
      computeOrderTotals({
        productSubtotal: 2499,
        paymentMethod: 'iyzico',
        onlinePaymentDiscountPercent: PCT,
      }).shippingFee,
      100
    );
    assert.equal(
      computeOrderTotals({
        productSubtotal: 2500,
        paymentMethod: 'iyzico',
        onlinePaymentDiscountPercent: PCT,
      }).shippingFee,
      0
    );
    assert.equal(
      computeOrderTotals({
        productSubtotal: 2501,
        paymentMethod: 'iyzico',
        onlinePaymentDiscountPercent: PCT,
      }).shippingFee,
      0
    );
  });

  it('1990 TL ürün + kapıda = 2090 ve 100 TL kargo', () => {
    const t = computeOrderTotals({
      productSubtotal: 1990,
      paymentMethod: 'kapida',
      isCod: true,
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.onlinePaymentDiscountAmount, 0);
    assert.equal(t.shippingFee, 100);
    assert.equal(t.total, 2090);
  });

  it('online ödemeden kapıda ödemeye geçiş indirimi kaldırır', () => {
    const online = computeOrderTotals({
      productSubtotal: 1195,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    const cod = computeOrderTotals({
      productSubtotal: 1195,
      paymentMethod: 'kapida',
      isCod: true,
      onlinePaymentDiscountPercent: PCT,
    });
    assert.ok(online.total < cod.total);
    assert.equal(cod.onlinePaymentDiscountAmount, 0);
  });

  it('admin kapalıyken percent 0 ile indirim yok', () => {
    const t = computeOrderTotals({
      productSubtotal: 1990,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: 0,
    });
    assert.equal(t.onlinePaymentDiscountAmount, 0);
    assert.equal(t.shippingFee, 100);
    assert.equal(t.total, 2090);
  });

  it('kampanya 995 paket fiyatı + online indirim', () => {
    const t = computeOrderTotals({
      productSubtotal: 995,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.onlinePaymentDiscountAmount, 29.85);
    assert.equal(t.shippingFee, 100);
    assert.equal(t.total, 1065.15);
  });

  it('özel kutu indirimli finalPrice + online indirim', () => {
    const boxAfterSizeDiscount = 850;
    const t = computeOrderTotals({
      productSubtotal: boxAfterSizeDiscount,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.onlinePaymentDiscountAmount, 25.5);
    assert.equal(t.total, 924.5);
  });

  it('normal ürün + kutu aynı sepet (1195 + 569,70 kutu)', () => {
    const t = computeOrderTotals({
      productSubtotal: 1195 + 569.7,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.shippingEligibleSubtotal, 1764.7);
    assert.equal(t.onlinePaymentDiscountAmount, 52.94);
    assert.equal(t.shippingFee, 100);
    assert.equal(t.total, 1811.76);
  });

  it('4995 TL cap 100 TL indirim', () => {
    const t = computeOrderTotals({
      productSubtotal: 4995,
      paymentMethod: 'iyzico',
      onlinePaymentDiscount: { percent: PCT, maxAmount: 100, minCartAmount: 0 },
    });
    assert.equal(t.onlinePaymentDiscountAmount, 100);
    assert.equal(t.shippingFee, 0);
    assert.equal(t.total, 4895);
  });

  it('kupon + online indirim birlikte (ürün toplamına)', () => {
    const t = computeOrderTotals({
      productSubtotal: 2000,
      couponCode: 'TEKLEZZET5',
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.shippingEligibleSubtotal, 1900);
    assert.equal(t.onlinePaymentDiscountAmount, 57);
    assert.equal(t.shippingFee, 100);
    assert.equal(t.total, 1943);
  });
});