import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { COUPON_CODE } from '../coupons';
import { CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID } from '../custom-box/defaults';
import { computeOrderTotals } from '../shipping/order-totals';
import {
  computeIyzicoCheckoutTotals,
  iyzicoTotalMatchesStoredOrder,
} from './iyzico-order-total';
import { buildIyzicoCheckoutBasket } from './iyzico-checkout-basket';
import {
  allocateIyzicoProductLinePrices,
  spreadKurusToTarget,
} from './iyzico-basket-allocate';

const UNLIMITED = {
  isEnabled: true,
  discountPercent: 3,
  maxDiscountAmount: null as number | null,
  minCartAmount: 0,
  liveActivated: true,
};

function buildBasketForSubtotal(
  productSubtotal: number,
  items: Array<{ id: string; product_id: string; price: number; line_type?: string; order_custom_box_id?: string }>,
  coupon?: string | null
) {
  const totals = computeOrderTotals({
    productSubtotal,
    couponCode: coupon,
    paymentMethod: 'iyzico',
    onlinePaymentDiscount: { percent: 3, maxAmount: null, minCartAmount: 0 },
  });
  const basket = buildIyzicoCheckoutBasket({
    orderItems: items,
    productNames: new Map(items.map((i) => [i.product_id, i.id])),
    boxLabels: new Map(),
    totals,
    payableTotal: totals.total,
  });
  return { totals, basket };
}

describe('iyzico kuruş dağıtımı', () => {
  it('spreadKurusToTarget tam toplam verir', () => {
    const gross = [33333, 33333, 33334];
    const out = spreadKurusToTarget(gross, 970000);
    assert.equal(out.reduce((a, b) => a + b, 0), 970000);
  });

  it('kupon + online iki aşamalı dağıtım toplamı korur', () => {
    const lineGross = [1990, 995];
    const totals = computeOrderTotals({
      productSubtotal: 2985,
      couponCode: COUPON_CODE,
      paymentMethod: 'iyzico',
      onlinePaymentDiscount: { percent: 3, maxAmount: null, minCartAmount: 0 },
    });
    const productAfterOnline =
      totals.shippingEligibleSubtotal - totals.onlinePaymentDiscountAmount;
    const prices = allocateIyzicoProductLinePrices({
      lineGross,
      productSubtotal: totals.productSubtotal,
      shippingEligibleSubtotal: totals.shippingEligibleSubtotal,
      productAfterOnline,
    });
    const sum = Math.round(prices.reduce((s, p) => s + p, 0) * 100);
    const target = Math.round(productAfterOnline * 100);
    assert.equal(sum, target);
  });
});

describe('iyzico pozitif sepet — senaryo matrisi', () => {
  it('995 TL + kargo', () => {
    const items = [{ id: 'r1', product_id: 'p1', price: 995 }];
    const { totals, basket } = buildBasketForSubtotal(995, items);
    assert.equal(totals.total, 1065.15);
    assert.equal(totals.shippingFee, 100);
    for (const row of basket.basketItems) {
      assert.ok(Number(row.price) > 0);
    }
    assert.ok(
      iyzicoTotalMatchesStoredOrder(Number(basket.paidPrice), totals.total)
    );
    assert.equal(basket.basketSum, totals.total);
  });

  it('1990 TL ücretsiz kargo', () => {
    const items = [{ id: 'r1', product_id: 'p1', price: 1990 }];
    const { totals, basket } = buildBasketForSubtotal(1990, items);
    assert.equal(totals.shippingFee, 0);
    assert.equal(totals.total, 1930.3);
    assert.equal(basket.basketItems.length, 1);
    assert.ok(Number(basket.basketItems[0].price) > 0);
  });

  it('4995 TL sınırsız indirim', () => {
    const items = [{ id: 'r1', product_id: 'p1', price: 4995 }];
    const { totals, basket } = buildBasketForSubtotal(4995, items);
    assert.equal(totals.onlinePaymentDiscountAmount, 149.85);
    assert.equal(totals.total, 4845.15);
    assert.equal(basket.basketSum, 4845.15);
  });

  it('10000 TL sepet', () => {
    const items = [{ id: 'r1', product_id: 'p1', price: 10_000 }];
    const { totals, basket } = buildBasketForSubtotal(10_000, items);
    assert.equal(totals.total, 9700);
    assert.equal(basket.basketSum, 9700);
  });
});

describe('kampanya + kutu + snapshot bekleyen sipariş', () => {
  it('karışık sepet — pozitif kalemler, toplam eşleşir', () => {
    const items = [
      { id: 'r1', product_id: 'p-c', price: 995 },
      { id: 'r2', product_id: 'p-f', price: 500 },
      {
        id: 'b1',
        product_id: CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID,
        line_type: 'custom_box',
        order_custom_box_id: 'box-1',
        price: 569.7,
      },
    ];
    const subtotal = 2064.7;
    const totals = computeIyzicoCheckoutTotals({
      productSubtotal: 1495,
      boxSubtotal: 569.7,
      order: {
        payment_method: 'iyzico',
        online_payment_discount_percent: 3,
        online_payment_discount_amount: 61.94,
        total_price: 2002.76,
      },
      onlineSettings: UNLIMITED,
    });
    const basket = buildIyzicoCheckoutBasket({
      orderItems: items,
      productNames: new Map([
        ['p-c', 'Kampanya'],
        ['p-f', 'Taze'],
      ]),
      boxLabels: new Map([['box-1', 'Kutu']]),
      totals,
      payableTotal: 2002.76,
    });
    assert.equal(totals.total, 2002.76);
    for (const row of basket.basketItems) {
      assert.ok(Number(row.price) > 0, row.id);
    }
    assert.ok(!basket.basketItems.some((r) => r.id === 'online-payment-discount'));
    assert.equal(basket.basketSum, 2002.76);
    void subtotal;
  });

  it('eski cap pending_payment snapshot — sepet stored total ile', () => {
    const items = [{ id: 'r1', product_id: 'p1', price: 4995 }];
    const totals = computeIyzicoCheckoutTotals({
      productSubtotal: 4995,
      order: {
        payment_method: 'iyzico',
        online_payment_discount_percent: 3,
        online_payment_discount_amount: 100,
        total_price: 4895,
      },
      onlineSettings: UNLIMITED,
    });
    assert.equal(totals.total, 4895);
    const basket = buildIyzicoCheckoutBasket({
      orderItems: items,
      productNames: new Map([['p1', 'Ürün']]),
      boxLabels: new Map(),
      totals,
      payableTotal: 4895,
    });
    assert.equal(basket.paidPrice, '4895.00');
    assert.equal(basket.basketSum, 4895);
  });
});

describe('kupon + online indirim', () => {
  it('TEKLEZET5 + %3 online — pozitif kalemler', () => {
    const items = [{ id: 'r1', product_id: 'p1', price: 2000 }];
    const { totals, basket } = buildBasketForSubtotal(2000, items, COUPON_CODE);
    assert.ok(totals.onlinePaymentDiscountAmount > 0);
    assert.equal(basket.basketSum, totals.total);
    for (const row of basket.basketItems) {
      assert.ok(Number(row.price) > 0);
    }
  });
});

describe('ödeme tutarı doğrulama (initialize politikası)', () => {
  it('stored !== recomputed → eşleşme yok', () => {
    const stored = 1065.15;
    const computedAfterAdminChange = 1050;
    assert.equal(iyzicoTotalMatchesStoredOrder(stored, computedAfterAdminChange), false);
  });

  it('snapshot ile recomputed uyumlu', () => {
    const totals = computeIyzicoCheckoutTotals({
      productSubtotal: 1195,
      order: {
        payment_method: 'iyzico',
        online_payment_discount_percent: 3,
        online_payment_discount_amount: 35.85,
        total_price: 1259.15,
      },
      onlineSettings: UNLIMITED,
    });
    assert.equal(
      iyzicoTotalMatchesStoredOrder(1259.15, totals.total),
      true
    );
  });
});