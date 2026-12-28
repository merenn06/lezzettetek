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

  it('2999 TL ürün toplamında 200 TL kargo', () => {
    assert.equal(calculateShipping(2999), BASE_SHIPPING_FEE);
    assert.equal(remainingForFreeShipping(2999), 1);
  });

  it('3000 TL ve üzeri ücretsiz kargo', () => {
    assert.equal(calculateShipping(3000), 0);
    assert.equal(calculateShipping(3001), 0);
    assert.equal(remainingForFreeShipping(3000), 0);
    assert.equal(remainingForFreeShipping(3001), 0);
  });

  it('constants match business rules', () => {
    assert.equal(BASE_SHIPPING_FEE, 200);
    assert.equal(FREE_SHIPPING_THRESHOLD, 3000);
  });
});

describe('computeOrderTotals without coupon', () => {
  it('aligns shipping and total at boundary amounts', () => {
    const t2999 = computeOrderTotals({ productSubtotal: 2999 });
    assert.equal(t2999.shippingFee, 200);
    assert.equal(t2999.total, 3199);

    const t3000 = computeOrderTotals({ productSubtotal: 3000 });
    assert.equal(t3000.shippingFee, 0);
    assert.equal(t3000.total, 3000);

    const t3001 = computeOrderTotals({ productSubtotal: 3001 });
    assert.equal(t3001.shippingFee, 0);
    assert.equal(t3001.total, 3001);
  });
});

describe('computeOrderTotals with coupon (5% TEKLEZZET5)', () => {
  it('kargo eşiği kupon öncesi ürün toplamına bakar', () => {
    const overThreshold = computeOrderTotals({
      productSubtotal: 3200,
      couponCode: 'TEKLEZZET5',
    });
    assert.equal(overThreshold.shippingEligibleSubtotal, 3200);
    assert.equal(overThreshold.shippingFee, 0);

    const atThreshold = computeOrderTotals({
      productSubtotal: FREE_SHIPPING_THRESHOLD,
      couponCode: 'TEKLEZZET5',
    });
    assert.equal(atThreshold.total, 2850);
    assert.equal(atThreshold.shippingFee, 0);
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
    assert.equal(productUnlocksFreeShipping(2750, 250), true);
    assert.equal(productUnlocksFreeShipping(2750, 249), false);
    assert.equal(productUnlocksFreeShipping(3000, 50), false);
  });
});