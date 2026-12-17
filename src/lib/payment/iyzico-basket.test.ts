import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID } from '@/lib/custom-box/defaults';
import {
  assertUniqueIyzicoBasketIds,
  buildIyzicoPhysicalBasketItems,
  isCustomBoxOrderItem,
  resolveIyzicoBasketItemId,
  splitOrderItemsForIyzico,
} from './iyzico-basket';
import { computeIyzicoCheckoutTotals } from './iyzico-order-total';
import { buildIyzicoCheckoutBasket } from './iyzico-checkout-basket';

const LIVE_ON = {
  isEnabled: true,
  discountPercent: 3,
  maxDiscountAmount: null,
  minCartAmount: 0,
  liveActivated: true,
};

describe('iyzico basket — özel kutu', () => {
  it('placeholder product_id kutuyu işaretler (line_type olmasa bile)', () => {
    assert.equal(
      isCustomBoxOrderItem({
        product_id: CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID,
        line_type: null,
      }),
      true
    );
  });

  it('birden fazla kutuda benzersiz basket id', () => {
    const items = [
      {
        id: 'oi-1',
        product_id: CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID,
        line_type: 'custom_box',
        order_custom_box_id: 'box-aaa',
        price: 541.21,
        quantity: 1,
      },
      {
        id: 'oi-2',
        product_id: CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID,
        line_type: 'custom_box',
        order_custom_box_id: 'box-bbb',
        price: 600,
        quantity: 1,
      },
    ];

    const basket = buildIyzicoPhysicalBasketItems(
      items,
      new Map(),
      new Map([
        ['box-aaa', '6 Kavanozluk Kutu'],
        ['box-bbb', '12 Kavanozluk Kutu'],
      ])
    );

    assert.equal(basket.length, 2);
    assert.notEqual(basket[0].id, basket[1].id);
    assertUniqueIyzicoBasketIds(basket);

    const sum = basket.reduce((s, row) => s + Number(row.price), 0);
    assert.equal(sum, 1141.21);
  });

  it('karışık sepet alt toplamları + online indirim toplamı', () => {
    const items = [
      {
        id: 'r1',
        product_id: 'p-campaign',
        quantity: 1,
        unit_price: 995,
        price: 995,
      },
      {
        id: 'r2',
        product_id: 'p-fresh',
        quantity: 1,
        unit_price: 500,
        price: 500,
      },
      {
        id: 'b1',
        product_id: CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID,
        line_type: 'custom_box',
        order_custom_box_id: 'box-1',
        price: 569.7,
        quantity: 1,
      },
    ];

    const { productSubtotal, boxSubtotal } = splitOrderItemsForIyzico(items);
    assert.equal(productSubtotal, 1495);
    assert.equal(boxSubtotal, 569.7);

    const totals = computeIyzicoCheckoutTotals({
      productSubtotal,
      boxSubtotal,
      order: {
        payment_method: 'iyzico',
        online_payment_discount_percent: 3,
        online_payment_discount_amount: 61.94,
        total_price: 2002.76,
      },
      onlineSettings: LIVE_ON,
    });

    assert.equal(totals.shippingFee, 100);
    assert.equal(totals.onlinePaymentDiscountAmount, 61.94);
    assert.equal(totals.total, 2102.76);

    const basket = buildIyzicoCheckoutBasket({
      orderItems: items,
      productNames: new Map([
        ['p-campaign', '995 Kampanya Paketi'],
        ['p-fresh', 'Taze 30 adet'],
      ]),
      boxLabels: new Map([['box-1', '6 Kavanozluk Kutu']]),
      totals,
      payableTotal: totals.total,
    });
  for (const row of basket.basketItems) {
      assert.ok(Number(row.price) > 0, row.id);
    }
    assert.equal(basket.basketSum, totals.total);
  });

  it('perakende satırlarda aynı ürün farklı order_items id ile ayrılır', () => {
    const idA = resolveIyzicoBasketItemId({
      id: 'row-a',
      product_id: 'same-product',
    });
    const idB = resolveIyzicoBasketItemId({
      id: 'row-b',
      product_id: 'same-product',
    });
    assert.notEqual(idA, idB);
  });
});