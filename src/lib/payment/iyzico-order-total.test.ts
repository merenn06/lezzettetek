import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeIyzicoPayableTotal,
  iyzicoTotalMatchesStoredOrder,
} from './iyzico-order-total';
import { PREVIEW_ONLINE_PAYMENT_DISCOUNT } from './online-discount-preview';

describe('iyzico payable total alignment', () => {
  const liveOn: typeof PREVIEW_ONLINE_PAYMENT_DISCOUNT = {
    isEnabled: true,
    discountPercent: 3,
    maxDiscountAmount: null,
    minCartAmount: 0,
    liveActivated: true,
  };

  it('matches stored order.total_price for 1195 + online', () => {
    const productSubtotal = 1195;
    const stored = computeIyzicoPayableTotal({
      productSubtotal,
      order: {
        payment_method: 'iyzico',
        online_payment_discount_percent: 3,
        total_price: 1259.15,
      },
      onlineSettings: liveOn,
    });
    assert.equal(stored, 1259.15);
    assert.equal(
      iyzicoTotalMatchesStoredOrder(1259.15, stored),
      true
    );
  });

  it('snapshot percent keeps old order when admin raises rate', () => {
    const prevPreview = process.env.ONLINE_PAYMENT_DISCOUNT_PREVIEW;
    const prevPublicPreview = process.env.NEXT_PUBLIC_ONLINE_PAYMENT_DISCOUNT_PREVIEW;
    delete process.env.ONLINE_PAYMENT_DISCOUNT_PREVIEW;
    delete process.env.NEXT_PUBLIC_ONLINE_PAYMENT_DISCOUNT_PREVIEW;

    const productSubtotal = 1990;
    const withSnap = computeIyzicoPayableTotal({
      productSubtotal,
      order: {
        payment_method: 'iyzico',
        online_payment_discount_percent: 3,
        total_price: 1930.3,
      },
      onlineSettings: {
        isEnabled: true,
        discountPercent: 5,
        maxDiscountAmount: null,
        minCartAmount: 0,
        liveActivated: true,
      },
    });
    const newRateOnly = computeIyzicoPayableTotal({
      productSubtotal,
      order: {
        payment_method: 'iyzico',
        online_payment_discount_percent: null,
        total_price: 0,
      },
      onlineSettings: {
        isEnabled: true,
        discountPercent: 5,
        maxDiscountAmount: null,
        minCartAmount: 0,
        liveActivated: true,
      },
    });
    assert.equal(withSnap, 1930.3);
    assert.ok(newRateOnly < withSnap);

    if (prevPreview !== undefined) {
      process.env.ONLINE_PAYMENT_DISCOUNT_PREVIEW = prevPreview;
    }
    if (prevPublicPreview !== undefined) {
      process.env.NEXT_PUBLIC_ONLINE_PAYMENT_DISCOUNT_PREVIEW = prevPublicPreview;
    }
  });

  it('eski cap sipariş snapshot tutarı korunur (admin sınırsız olsa bile)', () => {
    const total = computeIyzicoPayableTotal({
      productSubtotal: 4995,
      order: {
        payment_method: 'iyzico',
        online_payment_discount_percent: 3,
        online_payment_discount_amount: 100,
        total_price: 4895,
      },
      onlineSettings: liveOn,
    });
    assert.equal(total, 4895);
    assert.equal(iyzicoTotalMatchesStoredOrder(4895, total), true);
  });

  it('mixed retail + custom box subtotals', () => {
    const total = computeIyzicoPayableTotal({
      productSubtotal: 500,
      boxSubtotal: 695,
      order: {
        payment_method: 'iyzico',
        online_payment_discount_percent: 3,
      },
      onlineSettings: liveOn,
    });
    assert.equal(total, 1259.15);
  });
});