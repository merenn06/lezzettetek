import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { aggregateSourceProductDemand } from './aggregate-stock';
import type { ResolvedCustomBoxForOrder } from './resolve-order';

describe('aggregate source product demand', () => {
  it('sums retail items and box source lines', () => {
    const boxes: ResolvedCustomBoxForOrder[] = [
      {
        sizeId: 'jar_6',
        capacity: 6,
        label: '6',
        discountPercent: 0,
        subtotalBeforeDiscount: 600,
        discountAmount: 0,
        finalPrice: 600,
        resolvedLines: [
          {
            boxProductId: 'cbp-1',
            displayName: 'Garnitür',
            gramaj: null,
            imageUrl: null,
            unitJarPrice: 100,
            quantity: 2,
            sourceProductId: 'prod-garnitur',
            retailUnitPrice: 120,
          },
          {
            boxProductId: 'cbp-2',
            displayName: 'Enginar',
            gramaj: null,
            imageUrl: null,
            unitJarPrice: 100,
            quantity: 4,
            sourceProductId: 'prod-enginar',
            retailUnitPrice: 120,
          },
        ],
      },
      {
        sizeId: 'jar_3',
        capacity: 3,
        label: '3',
        discountPercent: 0,
        subtotalBeforeDiscount: 300,
        discountAmount: 0,
        finalPrice: 300,
        resolvedLines: [
          {
            boxProductId: 'cbp-1',
            displayName: 'Garnitür',
            gramaj: null,
            imageUrl: null,
            unitJarPrice: 100,
            quantity: 3,
            sourceProductId: 'prod-garnitur',
            retailUnitPrice: 120,
          },
        ],
      },
    ];

    const demand = aggregateSourceProductDemand(
      [{ product_id: 'prod-garnitur', product_name: 'Garnitür', unit_price: 120, quantity: 1 }],
      boxes
    );

    assert.equal(demand.get('prod-garnitur'), 6);
    assert.equal(demand.get('prod-enginar'), 4);
  });
});