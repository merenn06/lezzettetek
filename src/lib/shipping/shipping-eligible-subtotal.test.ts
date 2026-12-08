import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeCartShippingEligibleSubtotal,
  computeCustomBoxBuilderShippingEligible,
  customBoxUnlocksFreeShipping,
} from './shipping-eligible-subtotal';
import {
  FREE_SHIPPING_THRESHOLD,
  freeShippingProgressPercent,
  isFreeShippingEligible,
  remainingForFreeShipping,
} from '@/lib/shipping';
import type { CustomBoxCatalogProduct, StoredCustomBox } from '@/types/custom-box';
import type { Product } from '@/types/product';

const freshCatalog: CustomBoxCatalogProduct[] = [
  {
    id: 'fresh-cat-1',
    sourceProductId: 'fresh-prod-1',
    displayName: 'Taze Enginar',
    gramaj: '4lü',
    retailPrice: 250,
    priceByCapacity: { 3: null, 6: null, 12: null },
    unitJarPrice: 250,
    targetNetAmount: null,
    imageUrl: null,
    allowedCapacities: [],
    sortOrder: 1,
    catalogSection: 'fresh_artichoke',
    countsTowardBoxCapacity: false,
  },
];

function line(product: Product, quantity: number) {
  return { product, quantity };
}

describe('custom box builder shipping eligible subtotal', () => {
  it('1370 TL kutu, boş sepet — 620 TL kaldı, ~%68,84 progress', () => {
    const { combinedEligibleSubtotal, cartEligibleSubtotal } =
      computeCustomBoxBuilderShippingEligible({
        cartItems: [],
        cartBoxes: [],
        inProgressBoxFinalPrice: 1370,
        inProgressAddonLines: {},
        freshCatalog,
      });
    assert.equal(cartEligibleSubtotal, 0);
    assert.equal(combinedEligibleSubtotal, 1370);
    assert.equal(isFreeShippingEligible(combinedEligibleSubtotal), false);
    assert.equal(remainingForFreeShipping(combinedEligibleSubtotal), 620);
    const progress = freeShippingProgressPercent(combinedEligibleSubtotal);
    assert.ok(Math.abs(progress - 68.84321859) < 0.01, `progress ${progress}`);
    assert.equal(customBoxUnlocksFreeShipping(cartEligibleSubtotal, combinedEligibleSubtotal), false);
  });

  for (const [amount, free] of [
    [1989, false],
    [1990, true],
    [1991, true],
  ] as const) {
    it(`${amount} TL combined — ücretsiz kargo ${free}`, () => {
      const { combinedEligibleSubtotal } = computeCustomBoxBuilderShippingEligible({
        cartItems: [],
        cartBoxes: [],
        inProgressBoxFinalPrice: amount,
        inProgressAddonLines: {},
        freshCatalog,
      });
      assert.equal(combinedEligibleSubtotal, amount);
      assert.equal(isFreeShippingEligible(combinedEligibleSubtotal), free);
      if (free) {
        assert.equal(remainingForFreeShipping(combinedEligibleSubtotal), 0);
        assert.equal(freeShippingProgressPercent(combinedEligibleSubtotal), 100);
      }
    });
  }

  it('sepet zaten 1990+ iken kutu eklenince cartEligible ücretsiz sayılır', () => {
    const product: Product = {
      id: 'p1',
      slug: 'p1',
      name: 'Ürün',
      price: 1990,
      stock: 10,
      description: '',
      image_url: '',
      sales_channel: 'retail',
      is_active: true,
    };
    const { cartEligibleSubtotal, combinedEligibleSubtotal } =
      computeCustomBoxBuilderShippingEligible({
        cartItems: [line(product, 1)],
        cartBoxes: [],
        inProgressBoxFinalPrice: 1370,
        inProgressAddonLines: {},
        freshCatalog,
      });
    assert.equal(cartEligibleSubtotal, 1990);
    assert.equal(isFreeShippingEligible(cartEligibleSubtotal), true);
    assert.equal(isFreeShippingEligible(combinedEligibleSubtotal), true);
    assert.equal(customBoxUnlocksFreeShipping(cartEligibleSubtotal, combinedEligibleSubtotal), false);
  });

  it('sepet 500 TL + kutu 1490 TL — eşik aşılır, unlock mesajı', () => {
    const product: Product = {
      id: 'p1',
      slug: 'p1',
      name: 'Ürün',
      price: 500,
      stock: 10,
      description: '',
      image_url: '',
      sales_channel: 'retail',
      is_active: true,
    };
    const { cartEligibleSubtotal, combinedEligibleSubtotal } =
      computeCustomBoxBuilderShippingEligible({
        cartItems: [line(product, 1)],
        cartBoxes: [],
        inProgressBoxFinalPrice: 1490,
        inProgressAddonLines: {},
        freshCatalog,
      });
    assert.equal(cartEligibleSubtotal, 500);
    assert.equal(combinedEligibleSubtotal, 1990);
    assert.equal(customBoxUnlocksFreeShipping(cartEligibleSubtotal, combinedEligibleSubtotal), true);
  });

  it('düzenleme modunda taze ek çift sayılmaz', () => {
    const freshProduct: Product = {
      id: 'fresh-prod-1',
      slug: 'taze',
      name: 'Taze',
      price: 250,
      stock: 10,
      description: '',
      image_url: '',
      sales_channel: 'retail',
      is_active: true,
    };
    const box: StoredCustomBox = {
      id: 'box-edit',
      sizeId: 'jar_3',
      capacity: 3,
      label: '3 Kavanoz',
      discountPercent: 10,
      lines: [],
      subtotalBeforeDiscount: 1000,
      discountAmount: 100,
      finalPrice: 900,
      addonLines: [
        {
          boxProductId: 'fresh-cat-1',
          sourceProductId: 'fresh-prod-1',
          displayName: 'Taze',
          gramaj: null,
          imageUrl: null,
          unitJarPrice: 250,
          quantity: 2,
        },
      ],
    };
    const { combinedEligibleSubtotal } = computeCustomBoxBuilderShippingEligible({
      cartItems: [line(freshProduct, 2)],
      cartBoxes: [box],
      editingBoxId: 'box-edit',
      inProgressBoxFinalPrice: 1000,
      inProgressAddonLines: { 'fresh-cat-1': 2 },
      freshCatalog,
    });
    assert.equal(combinedEligibleSubtotal, 1000 + 500);
  });

  it('FREE_SHIPPING_THRESHOLD 1990', () => {
    assert.equal(FREE_SHIPPING_THRESHOLD, 1990);
  });
});

describe('cart shipping eligible matches cart total helper', () => {
  it('ürün + kutu finalPrice', () => {
    const p: Product = {
      id: 'a',
      slug: 'a',
      name: 'A',
      price: 300,
      stock: 1,
      description: '',
      image_url: '',
      sales_channel: 'retail',
      is_active: true,
    };
    const boxes: StoredCustomBox[] = [
      {
        id: 'b1',
        sizeId: 'jar_3',
        capacity: 3,
        label: 'Kutu',
        discountPercent: 0,
        lines: [],
        subtotalBeforeDiscount: 1370,
        discountAmount: 0,
        finalPrice: 1370,
      },
    ];
    assert.equal(computeCartShippingEligibleSubtotal([line(p, 1)], boxes), 1670);
  });
});