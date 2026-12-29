import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCartOrderTotals } from '../cart/use-cart-order-totals';
import { buildOrderFinancialSummaryFromStoredOrder } from '../orders/order-financial-summary';
import { buildIyzicoCheckoutBasket } from '../payment/iyzico-checkout-basket';
import { computeIyzicoCheckoutTotals } from '../payment/iyzico-order-total';
import { freeShippingStatusMessage } from '../shipping';
import { basketDiscountFromNotes, basketDiscountTag } from './basket-discount';
import { FREE_SHIPPING_PROMO_TAG } from './free-shipping-promo';
import { computeOrderTotals } from './order-totals';

const ONLINE = { percent: 3, maxAmount: null, minCartAmount: 0 };
const LIVE = {
  isEnabled: true,
  discountPercent: 3,
  liveActivated: true,
  maxDiscountAmount: null,
  minCartAmount: 0,
};

const TABLE: Array<[subtotal: number, cod: number, online: number]> = [
  [1000, 1200, 1170],
  [2500, 2700, 2625],
  [2999, 3199, 3109.03],
  [3000, 3000, 2910],
  [5000, 5000, 4850],
  [6000, 6000, 5820],
  [6001, 5880.98, 5700.95],
  [7000, 6860, 6650],
  [10000, 9800, 9500],
];

const totals = (productSubtotal: number, paymentMethod: 'iyzico' | 'kapida' | 'havale') =>
  computeOrderTotals({
    productSubtotal,
    paymentMethod,
    isCod: paymentMethod === 'kapida',
    onlinePaymentDiscount: ONLINE,
  });

describe('kargo ve indirim politikası tablosu', () => {
  for (const [subtotal, cod, online] of TABLE) {
    it(`${subtotal} TL → kapıda/havale ${cod}, online ${online}`, () => {
      assert.equal(totals(subtotal, 'kapida').total, Number((cod + 75).toFixed(2)));
      assert.equal(totals(subtotal, 'havale').total, cod);
      assert.equal(totals(subtotal, 'iyzico').total, online);

      const cart = buildCartOrderTotals(subtotal, ONLINE);
      assert.equal(cart.baseline.total, cod);
      assert.equal(cart.online.total, online);
    });

    it(`${subtotal} TL → iyzico'ya giden sepet ${online}`, () => {
      const created = totals(subtotal, 'iyzico');
      const payable = computeIyzicoCheckoutTotals({
        productSubtotal: subtotal,
        order: {
          payment_method: 'iyzico',
          online_payment_discount_percent: 3,
          online_payment_discount_amount: created.onlinePaymentDiscountAmount,
          shipping_fee: created.shippingFee,
          notes: basketDiscountTag(created.basketDiscountAmount),
          total_price: created.total,
        },
        onlineSettings: LIVE,
      });
      assert.equal(payable.total, online);
      const basket = buildIyzicoCheckoutBasket({
        orderItems: [{ id: 'r1', product_id: 'p1', price: subtotal }],
        productNames: new Map([['p1', 'Ürün']]),
        boxLabels: new Map(),
        totals: payable,
        payableTotal: created.total,
      });
      assert.equal(basket.basketSum, online);
    });
  }

  it('indirimler toplamsaldır, kargoya uygulanmaz', () => {
    const t = totals(10000, 'iyzico');
    assert.equal(t.basketDiscountAmount, 200);
    assert.equal(t.onlinePaymentDiscountAmount, 300);
    assert.equal(t.totalDiscountAmount, 500);
    assert.equal(totals(1000, 'iyzico').onlinePaymentDiscountAmount, 30);
  });

  it('tam 6.000 TL ekstra indirim almaz', () => {
    assert.equal(totals(6000, 'kapida').basketDiscountAmount, 0);
    assert.equal(totals(6000.01, 'kapida').basketDiscountAmount, 120);
  });

  it('kargo mesajları', () => {
    assert.match(freeShippingStatusMessage(2999), /^Ücretsiz kargoya 1(,00)? TL kaldı!$/);
    assert.equal(freeShippingStatusMessage(3000), 'Kargonuz ücretsiz!');
  });
});

describe('geçmiş siparişler değişmez', () => {
  it('ödemesi bekleyen eski sipariş 100 TL kargoyla ödenir', () => {
    const t = computeIyzicoCheckoutTotals({
      productSubtotal: 1195,
      order: {
        payment_method: 'iyzico',
        online_payment_discount_percent: 3,
        online_payment_discount_amount: 35.85,
        shipping_fee: 100,
        notes: null,
        total_price: 1259.15,
      },
      onlineSettings: LIVE,
    });
    assert.equal(t.total, 1259.15);
  });

  it('6.000 TL üzeri eski siparişe sonradan indirim eklenmez', () => {
    const summary = buildOrderFinancialSummaryFromStoredOrder(
      { total_price: 7000, shipping_fee: 0, discount_amount: 0, notes: '5.kat' },
      7000
    );
    assert.equal(summary.grandTotal, 7000);
    assert.equal(summary.basketDiscount, 0);
  });

  it('indirim etiketi kampanya etiketiyle birlikte okunur', () => {
    const tag = basketDiscountTag(120.02);
    assert.equal(basketDiscountFromNotes(tag), 120.02);
    assert.equal(basketDiscountFromNotes(`${FREE_SHIPPING_PROMO_TAG};${tag}`), 120.02);
    assert.equal(basketDiscountFromNotes('5.kat'), 0);
    assert.equal(basketDiscountFromNotes(null), 0);
  });
});
