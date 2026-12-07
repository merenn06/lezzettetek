import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateCustomBoxPricing, countSelectedJars } from './pricing';
import { validateCustomBoxBuild } from './validate';
import type { CustomBoxCatalogProduct, CustomBoxSizeConfig } from '@/types/custom-box';

const size6: CustomBoxSizeConfig = {
  id: 'jar_6',
  capacity: 6,
  discountPercent: 10,
  isEnabled: true,
  sortOrder: 2,
  label: '6 Kavanozluk Kutu',
};

const catalog: CustomBoxCatalogProduct[] = [
  {
    id: 'cbp-1',
    sourceProductId: 'p1',
    displayName: 'Enginar',
    gramaj: '650 g',
    retailPrice: 200,
    priceByCapacity: { 3: 150, 6: 120, 12: 100 },
    unitJarPrice: 120,
    targetNetAmount: null,
    imageUrl: null,
    allowedCapacities: [3, 6, 12],
    sortOrder: 1,
    catalogSection: 'jar',
    countsTowardBoxCapacity: true,
  },
];

describe('custom box pricing', () => {
  it('sums tier prices without extra global box discount', () => {
    const pricing = calculateCustomBoxPricing(
      [{ unitJarPrice: 100, quantity: 6, retailUnitPrice: 120 }],
      10
    );
    assert.equal(pricing.finalPrice, 600);
    assert.equal(pricing.savingsAmount, 120);
    assert.equal(pricing.compareAtSubtotal, 720);
  });
});

describe('custom box validation', () => {
  it('rejects incomplete box', () => {
    const result = validateCustomBoxBuild({
      size: size6,
      selections: [{ boxProductId: 'cbp-1', quantity: 4 }],
      catalog,
      stockByProductId: new Map([
        [
          'cbp-1',
          {
            id: 'cbp-1',
            usesSourceStock: true,
            dedicatedStock: null,
            sourceProductId: 'prod-1',
            sourceProductStock: 20,
          },
        ],
      ]),
    });
    assert.equal(result.ok, false);
  });

  it('rejects fresh_addon in box selections', () => {
    const fresh: CustomBoxCatalogProduct = {
      id: 'fresh-1',
      sourceProductId: 'p-fresh',
      displayName: 'Taze 30',
      gramaj: null,
      retailPrice: 100,
      priceByCapacity: { 3: null, 6: null, 12: null },
      unitJarPrice: 100,
      targetNetAmount: null,
      imageUrl: null,
      allowedCapacities: [],
      sortOrder: 99,
      catalogSection: 'fresh_artichoke',
      countsTowardBoxCapacity: false,
    };
    const result = validateCustomBoxBuild({
      size: size6,
      selections: [{ boxProductId: 'fresh-1', quantity: 6 }],
      catalog: [...catalog, fresh],
      stockByProductId: new Map(),
    });
    assert.equal(result.ok, false);
  });

  it('accepts full box with stock', () => {
    const result = validateCustomBoxBuild({
      size: size6,
      selections: [{ boxProductId: 'cbp-1', quantity: 6 }],
      catalog,
      stockByProductId: new Map([
        [
          'cbp-1',
          {
            id: 'cbp-1',
            usesSourceStock: true,
            dedicatedStock: null,
            sourceProductId: 'prod-1',
            sourceProductStock: 20,
          },
        ],
      ]),
    });
    assert.equal(result.ok, true);
      if (result.ok) {
      assert.equal(result.pricing.finalPrice, 720);
    }
  });
});

describe('jar counting', () => {
  it('counts total jars in selection map', () => {
    assert.equal(countSelectedJars({ p1: 2, p2: 1 }), 3);
  });
});