import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BASE_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  calculateShipping,
  remainingForFreeShipping,
} from '../shipping';
import { computeOrderTotals } from './order-totals';
import {
  pickCartUpsellProducts,
  productUnlocksFreeShipping,
} from '../cart/suggest-upsell-products';
import type { Product } from '@/types/product';

describe('calculateShipping thresholds', () => {
  it('boş sepette kargo tahsil edilmez', () => {
    assert.equal(calculateShipping(0), 0);
    assert.equal(computeOrderTotals({ productSubtotal: 0 }).shippingFee, 0);
    assert.equal(computeOrderTotals({ productSubtotal: 0 }).total, 0);
  });

  it('2499 TL ürün toplamında 100 TL kargo', () => {
    assert.equal(calculateShipping(2499), BASE_SHIPPING_FEE);
    assert.equal(remainingForFreeShipping(2499), 1);
  });

  it('2500 TL ve üzeri ücretsiz kargo', () => {
    assert.equal(calculateShipping(2500), 0);
    assert.equal(calculateShipping(2501), 0);
    assert.equal(remainingForFreeShipping(2500), 0);
    assert.equal(remainingForFreeShipping(2501), 0);
  });

  it('constants match business rules', () => {
    assert.equal(BASE_SHIPPING_FEE, 100);
    assert.equal(FREE_SHIPPING_THRESHOLD, 2500);
  });
});

describe('computeOrderTotals without coupon', () => {
  it('aligns shipping and total at boundary amounts', () => {
    const t2499 = computeOrderTotals({ productSubtotal: 2499 });
    assert.equal(t2499.shippingFee, 100);
    assert.equal(t2499.total, 2599);

    const t2500 = computeOrderTotals({ productSubtotal: 2500 });
    assert.equal(t2500.shippingFee, 0);
    assert.equal(t2500.total, 2500);

    const t2501 = computeOrderTotals({ productSubtotal: 2501 });
    assert.equal(t2501.shippingFee, 0);
    assert.equal(t2501.total, 2501);
  });
});

describe('computeOrderTotals with coupon (5% TEKLEZZET5)', () => {
  it('uses discounted product subtotal for free shipping eligibility', () => {
    const overThreshold = computeOrderTotals({
      productSubtotal: 2700,
      couponCode: 'TEKLEZZET5',
    });
    assert.equal(overThreshold.shippingEligibleSubtotal, 2565);
    assert.equal(overThreshold.shippingFee, 0);

    const atThreshold = computeOrderTotals({
      productSubtotal: FREE_SHIPPING_THRESHOLD,
      couponCode: 'TEKLEZZET5',
    });
    assert.equal(atThreshold.shippingEligibleSubtotal, 2375);
    assert.equal(atThreshold.shippingFee, 100);
  });
});

describe('pickCartUpsellProducts', () => {
  const baseProduct = (id: string, price: number): Product => ({
    id,
    name: `Ürün ${id}`,
    slug: id,
    price,
    stock: 10,
    description: '',
    image_url: '/x.webp',
    sales_channel: 'retail',
    is_active: true,
  });

  it('prioritizes lowest priced products that unlock free shipping', () => {
    const catalog = [
      baseProduct('a', 300),
      baseProduct('b', 250),
      baseProduct('c', 400),
    ];
    const picked = pickCartUpsellProducts({
      catalog,
      cartProductIds: [],
      remainingForFreeShipping: 250,
      freeShippingAlready: false,
    });
    assert.deepEqual(picked.map((p) => p.id), ['b', 'a', 'c']);
  });

  it('productUnlocksFreeShipping only when threshold is crossed', () => {
    assert.equal(productUnlocksFreeShipping(2250, 250), true);
    assert.equal(productUnlocksFreeShipping(2250, 249), false);
    assert.equal(productUnlocksFreeShipping(2500, 50), false);
  });
});