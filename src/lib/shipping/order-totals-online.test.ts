import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeOrderTotals } from './order-totals';
import { calculateShipping } from '../shipping';

describe('online payment discount (iyzico)', () => {
  const PCT = 3;

  it('1195 TL ürün + online = 1159,15 + 200 kargo', () => {
    const t = computeOrderTotals({
      productSubtotal: 1195,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.onlinePaymentDiscountAmount, 35.85);
    assert.equal(t.shippingFee, 200);
    assert.equal(calculateShipping(t.shippingEligibleSubtotal), 200);
    assert.equal(t.total, 1359.15);
  });

  it('1990 TL ürün + online = 2130,30 ve 200 TL kargo', () => {
    const t = computeOrderTotals({
      productSubtotal: 1990,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.shippingFee, 200);
    assert.equal(t.onlinePaymentDiscountAmount, 59.7);
    assert.equal(t.total, 2130.3);
  });

  it('3000 TL ürün + online = 2910 ve ücretsiz kargo', () => {
    const t = computeOrderTotals({
      productSubtotal: 3000,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.shippingFee, 0);
    assert.equal(t.onlinePaymentDiscountAmount, 90);
    assert.equal(t.total, 2910);
  });

  it('2999, 3000 ve 3001 TL kargo sınırı online indirimden bağımsız', () => {
    assert.equal(
      computeOrderTotals({
        productSubtotal: 2999,
        paymentMethod: 'iyzico',
        onlinePaymentDiscountPercent: PCT,
      }).shippingFee,
      200
    );
    assert.equal(
      computeOrderTotals({
        productSubtotal: 3000,
        paymentMethod: 'iyzico',
        onlinePaymentDiscountPercent: PCT,
      }).shippingFee,
      0
    );
    assert.equal(
      computeOrderTotals({
        productSubtotal: 3001,
        paymentMethod: 'iyzico',
        onlinePaymentDiscountPercent: PCT,
      }).shippingFee,
      0
    );
  });

  it('1990 TL ürün + kapıda = 2190 ve 200 TL kargo', () => {
    const t = computeOrderTotals({
      productSubtotal: 1990,
      paymentMethod: 'kapida',
      isCod: true,
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.onlinePaymentDiscountAmount, 0);
    assert.equal(t.shippingFee, 200);
    assert.equal(t.total, 2265);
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
    assert.equal(t.shippingFee, 200);
    assert.equal(t.total, 2190);
  });

  it('kampanya 995 paket fiyatı + online indirim', () => {
    const t = computeOrderTotals({
      productSubtotal: 995,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.onlinePaymentDiscountAmount, 29.85);
    assert.equal(t.shippingFee, 200);
    assert.equal(t.total, 1165.15);
  });

  it('özel kutu indirimli finalPrice + online indirim', () => {
    const boxAfterSizeDiscount = 850;
    const t = computeOrderTotals({
      productSubtotal: boxAfterSizeDiscount,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.onlinePaymentDiscountAmount, 25.5);
    assert.equal(t.total, 1024.5);
  });

  it('normal ürün + kutu aynı sepet (1195 + 569,70 kutu)', () => {
    const t = computeOrderTotals({
      productSubtotal: 1195 + 569.7,
      paymentMethod: 'iyzico',
      onlinePaymentDiscountPercent: PCT,
    });
    assert.equal(t.shippingEligibleSubtotal, 1764.7);
    assert.equal(t.onlinePaymentDiscountAmount, 52.94);
    assert.equal(t.shippingFee, 200);
    assert.equal(t.total, 1911.76);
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
    assert.equal(t.shippingEligibleSubtotal, 2000);
    assert.equal(t.onlinePaymentDiscountAmount, 60);
    assert.equal(t.shippingFee, 200);
    assert.equal(t.total, 2040);
  });
});