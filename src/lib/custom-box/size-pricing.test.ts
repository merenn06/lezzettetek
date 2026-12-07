import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateRemainingAmount } from './cost-model';
import { calculateCustomBoxPricing } from './pricing';
import {
  calculateRealDiscountPercent,
  calculateTieredBoxPricing,
  getCatalogUnitPriceForCapacity,
  isPurchasableForBoxCapacity,
  normalizeTieredBoxPrices,
} from './size-pricing';
import { validateCustomBoxBuild } from './validate';
import type { CustomBoxCatalogProduct, CustomBoxSizeConfig } from '@/types/custom-box';

const size6: CustomBoxSizeConfig = {
  id: 'jar_6',
  capacity: 6,
  discountPercent: 15,
  isEnabled: true,
  sortOrder: 2,
  label: '6 Kavanozluk Kutu',
};

function jarProduct(overrides: Partial<CustomBoxCatalogProduct> = {}): CustomBoxCatalogProduct {
  return {
    id: 'cbp-1',
    sourceProductId: 'p1',
    displayName: 'Domates',
    gramaj: '650 g',
    retailPrice: 200,
    priceByCapacity: { 3: 150, 6: 120, 12: 100 },
    tierColumnsPresent: true,
    unitJarPrice: 120,
    targetNetAmount: 50,
    imageUrl: null,
    allowedCapacities: [3, 6, 12],
    sortOrder: 1,
    catalogSection: 'jar',
    countsTowardBoxCapacity: true,
    ...overrides,
  };
}

describe('tiered unit prices', () => {
  it('reads price per capacity', () => {
    const p = jarProduct();
    assert.equal(getCatalogUnitPriceForCapacity(p, 6), 120);
    assert.equal(getCatalogUnitPriceForCapacity(p, 3), 150);
  });

  it('falls back legacy unit_jar_price when tier columns absent', () => {
    const tiers = normalizeTieredBoxPrices({
      priceByCapacity: { 3: null, 6: null, 12: null },
      unitJarPrice: 99,
      tierColumnsPresent: false,
    });
    assert.equal(tiers[6], 99);
  });

  it('does not fall back legacy when tier columns present', () => {
    const tiers = normalizeTieredBoxPrices({
      priceByCapacity: { 3: 10, 6: null, 12: null },
      unitJarPrice: 99,
      tierColumnsPresent: true,
    });
    assert.equal(tiers[3], 10);
    assert.equal(tiers[6], null);
  });

  it('computes real discount vs retail', () => {
    assert.equal(calculateRealDiscountPercent(200, 120), 40);
  });
});

describe('calculateTieredBoxPricing', () => {
  it('does not apply global box discount percent', () => {
    const r = calculateTieredBoxPricing([
      { boxUnitPrice: 100, retailUnitPrice: 200, quantity: 6 },
    ]);
    assert.equal(r.finalPrice, 600);
    assert.equal(r.savingsAmount, 600);
    assert.equal(r.effectiveDiscountPercent, 50);
  });

  it('supports duplicate product lines (same sku multiple jars)', () => {
    const r = calculateTieredBoxPricing([
      { boxUnitPrice: 100, retailUnitPrice: 150, quantity: 4 },
      { boxUnitPrice: 80, retailUnitPrice: 150, quantity: 2 },
    ]);
    assert.equal(r.finalPrice, 560);
  });

  it('legacy calculateCustomBoxPricing ignores discountPercent arg', () => {
    const r = calculateCustomBoxPricing(
      [{ unitJarPrice: 50, quantity: 3, retailUnitPrice: 100 }],
      99
    );
    assert.equal(r.finalPrice, 150);
    assert.equal(r.savingsAmount, 150);
  });
});

describe('validateCustomBoxBuild', () => {
  it('rejects missing price for box size', () => {
    const catalog = [
      jarProduct({ priceByCapacity: { 3: 100, 6: null, 12: 100 }, unitJarPrice: null }),
    ];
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
            sourceProductId: 'p1',
            sourceProductStock: 20,
          },
        ],
      ]),
    });
    assert.equal(result.ok, false);
  });

  it('accepts full mixed box at tier prices', () => {
    const catalog = [
      jarProduct({ id: 'cbp-1', priceByCapacity: { 3: 150, 6: 120, 12: 100 } }),
      jarProduct({
        id: 'cbp-2',
        displayName: 'Bamya',
        priceByCapacity: { 3: 140, 6: 110, 12: 90 },
        unitJarPrice: 110,
      }),
    ];
    const result = validateCustomBoxBuild({
      size: size6,
      selections: [
        { boxProductId: 'cbp-1', quantity: 4 },
        { boxProductId: 'cbp-2', quantity: 2 },
      ],
      catalog,
      stockByProductId: new Map(
        ['cbp-1', 'cbp-2'].map((id) => [
          id,
          {
            id,
            usesSourceStock: true,
            dedicatedStock: null,
            sourceProductId: 'x',
            sourceProductStock: 30,
          },
        ] as const)
      ),
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.pricing.finalPrice, 4 * 120 + 2 * 110);
      assert.equal(result.discountPercent, result.pricing.effectiveDiscountPercent);
    }
  });
});

describe('free shipping threshold in cost model', () => {
  it('charges customer shipping below 1990', () => {
    const r = calculateRemainingAmount({
      productTotal: 1500,
      capacity: 6,
      paymentKind: 'online',
      targetNetTotal: 0,
    });
    assert.equal(r.customerShipping, 100);
  });

  it('waives customer shipping at 1990+', () => {
    const r = calculateRemainingAmount({
      productTotal: 2000,
      capacity: 6,
      paymentKind: 'online',
      targetNetTotal: 0,
    });
    assert.equal(r.customerShipping, 0);
  });
});

describe('client price manipulation guard', () => {
  it('server validation uses DB tier price not client payload', () => {
    const catalog = [jarProduct()];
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
            sourceProductId: 'p1',
            sourceProductStock: 20,
          },
        ],
      ]),
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.pricing.finalPrice, 720);
      assert.notEqual(result.pricing.finalPrice, 1);
    }
  });
});

describe('fresh addon', () => {
  it('uses unit_jar_price for purchasability', () => {
    const fresh = jarProduct({
      catalogSection: 'fresh_artichoke',
      countsTowardBoxCapacity: false,
      unitJarPrice: 250,
      priceByCapacity: { 3: null, 6: null, 12: null },
    });
    assert.equal(isPurchasableForBoxCapacity(fresh, 6), true);
  });
});