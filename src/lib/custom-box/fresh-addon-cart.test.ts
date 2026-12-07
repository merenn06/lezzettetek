import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mergeCartItemsWithFreshAddons } from './fresh-addon-cart';
import type { CustomBoxCatalogProduct, StoredCustomBox } from '@/types/custom-box';

const freshCatalog: CustomBoxCatalogProduct[] = [
  {
    id: 'fresh-cbp',
    sourceProductId: 'fresh-prod-1',
    sourceProductSlug: 'taze-30',
    displayName: 'Taze 30 adet',
    gramaj: null,
    retailPrice: 500,
    priceByCapacity: { 3: null, 6: null, 12: null },
    unitJarPrice: 500,
    targetNetAmount: null,
    imageUrl: null,
    allowedCapacities: [],
    sortOrder: 1,
    catalogSection: 'fresh_artichoke',
    countsTowardBoxCapacity: false,
    sourceProductStock: 50,
  },
];

describe('fresh addon cart merge', () => {
  it('replaces fresh lines from all boxes without duplicating', () => {
    const boxes: StoredCustomBox[] = [
      {
        id: 'b1',
        sizeId: 'jar_6',
        capacity: 6,
        label: '6',
        discountPercent: 0,
        lines: [],
        subtotalBeforeDiscount: 0,
        discountAmount: 0,
        finalPrice: 0,
        addonLines: [
          {
            boxProductId: 'fresh-cbp',
            sourceProductId: 'fresh-prod-1',
            displayName: 'Taze 30 adet',
            gramaj: null,
            imageUrl: null,
            unitJarPrice: 500,
            quantity: 1,
          },
        ],
      },
    ];

    const merged = mergeCartItemsWithFreshAddons([], boxes, freshCatalog);
    assert.equal(merged.length, 1);
    assert.equal(merged[0].product.id, 'fresh-prod-1');
    assert.equal(merged[0].quantity, 1);
  });
});