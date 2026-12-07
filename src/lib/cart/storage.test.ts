import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseLegacyCartPayload } from './storage';
import type { Product } from '@/types/product';

const sampleProduct: Product = {
  id: 'prod-1',
  slug: 'enginar',
  name: 'Enginar',
  price: 199,
  stock: 10,
  description: 'Test',
  image_url: '/x.webp',
  is_active: true,
  sales_channel: 'retail',
};

describe('cart storage v1 migration', () => {
  it('migrates legacy v1 array into items-only payload', () => {
    const raw = JSON.stringify([
      { product: sampleProduct, quantity: 2 },
      { product: { ...sampleProduct, id: '' }, quantity: 1 },
    ]);
    const payload = parseLegacyCartPayload(raw);
    assert.equal(payload.customBoxes.length, 0);
    assert.equal(payload.items.length, 1);
    assert.equal(payload.items[0]!.quantity, 2);
    assert.equal(payload.items[0]!.product.id, 'prod-1');
  });

  it('returns empty payload for invalid legacy json', () => {
    const payload = parseLegacyCartPayload('not-json');
    assert.deepEqual(payload, { items: [], customBoxes: [] });
  });
});