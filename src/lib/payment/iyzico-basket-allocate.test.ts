import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  allocateIyzicoProductLinePrices,
  spreadKurusToTarget,
} from './iyzico-basket-allocate';

describe('spreadKurusToTarget', () => {
  it('boş ağırlık', () => {
    assert.deepEqual(spreadKurusToTarget([], 100), []);
  });

  it('tek kalem tüm hedef', () => {
    assert.deepEqual(spreadKurusToTarget([10000], 9700), [9700]);
  });

  it('çok satırda kuruş kaybı olmaz', () => {
    const weights = [1, 1, 1].map(() => 33333);
    const target = 970000;
    const out = spreadKurusToTarget(weights, target);
    assert.equal(out.reduce((a, b) => a + b, 0), target);
    assert.ok(out.every((c) => c > 0));
  });
});

describe('allocateIyzicoProductLinePrices', () => {
  it('kargo indirimine girmez — ürün toplamı hedefi', () => {
    const prices = allocateIyzicoProductLinePrices({
      lineGross: [995],
      productSubtotal: 995,
      shippingEligibleSubtotal: 995,
      productAfterOnline: 965.15,
    });
    assert.equal(prices.length, 1);
    assert.equal(Math.round(prices[0] * 100), 96515);
  });
});