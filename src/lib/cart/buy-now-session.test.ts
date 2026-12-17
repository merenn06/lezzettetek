import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import type { Product } from '@/types/product';
import {
  claimBuyNowClick,
  parseBuyNowPayload,
  resetBuyNowClickGuard,
} from './buy-now-session';

const product: Product = {
  id: 'p1',
  slug: 'enginar',
  name: 'Enginar Kavanozu',
  price: 325,
  stock: 4,
  description: 'Test',
  image_url: '/x.webp',
};

describe('buy now session', () => {
  beforeEach(() => {
    resetBuyNowClickGuard();
  });

  it('parses a fresh payload and clamps quantity to stock', () => {
    const now = 1_000_000;
    const raw = JSON.stringify({
      product,
      quantity: 9,
      createdAt: now - 1000,
    });
    const session = parseBuyNowPayload(raw, now);
    assert.equal(session?.quantity, 4);
    assert.equal(session?.product.id, 'p1');
  });

  it('rejects expired, empty and invalid payloads', () => {
    const now = 5_000_000;
    const expired = JSON.stringify({
      product,
      quantity: 1,
      createdAt: now - 31 * 60 * 1000,
    });
    assert.equal(parseBuyNowPayload(expired, now), null);
    assert.equal(parseBuyNowPayload(null, now), null);
    assert.equal(parseBuyNowPayload('{', now), null);
    assert.equal(
      parseBuyNowPayload(JSON.stringify({ product: { id: 'x' }, quantity: 1, createdAt: now }), now),
      null
    );
  });

  it('ignores a second click inside the dedupe window', () => {
    assert.equal(claimBuyNowClick(10_000), true);
    assert.equal(claimBuyNowClick(10_500), false);
    assert.equal(claimBuyNowClick(11_200), true);
  });
});
