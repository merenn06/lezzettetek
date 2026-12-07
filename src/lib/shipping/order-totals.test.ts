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

  it('1989 TL ürün toplamında 100 TL kargo', () => {
    assert.equal(calculateShipping(1989), BASE_SHIPPING_FEE);
    assert.equal(remainingForFreeShipping(1989), 1);
  });

  it('1990 TL ve üzeri ücretsiz kargo', () => {
    assert.equal(calculateShipping(1990), 0);
    assert.equal(calculateShipping(1991), 0);
    assert.equal(remainingForFreeShipping(1990), 0);
    assert.equal(remainingForFreeShipping(1991), 0);
  });

  it('constants match business rules', () => {
    assert.equal(BASE_SHIPPING_FEE, 100);
    assert.equal(FREE_SHIPPING_THRESHOLD, 1990);
  });
});

describe('computeOrderTotals without coupon', () => {
  it('aligns shipping and total at boundary amounts', () => {
    const t1989 = computeOrderTotals({ productSubtotal: 1989 });
    assert.equal(t1989.shippingFee, 100);
    assert.equal(t1989.total, 2089);

    const t1990 = computeOrderTotals({ productSubtotal: 1990 });
    assert.equal(t1990.shippingFee, 0);
    assert.equal(t1990.total, 1990);

    const t1991 = computeOrderTotals({ productSubtotal: 1991 });
    assert.equal(t1991.shippingFee, 0);
    assert.equal(t1991.total, 1991);
  });
});

describe('computeOrderTotals with coupon (5% TEKLEZZET5)', () => {
  it('uses discounted product subtotal for free shipping eligibility', () => {
    const overThreshold = computeOrderTotals({
      productSubtotal: 2100,
      couponCode: 'TEKLEZZET5',
    });
    assert.equal(overThreshold.shippingEligibleSubtotal, 1995);
    assert.equal(overThreshold.shippingFee, 0);

    const atThreshold = computeOrderTotals({
      productSubtotal: FREE_SHIPPING_THRESHOLD,
      couponCode: 'TEKLEZZET5',
    });
    assert.equal(atThreshold.shippingEligibleSubtotal, 1890.5);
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
    assert.equal(productUnlocksFreeShipping(1740, 250), true);
    assert.equal(productUnlocksFreeShipping(1740, 249), false);
    assert.equal(productUnlocksFreeShipping(1990, 50), false);
  });
});