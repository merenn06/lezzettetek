import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CUSTOM_BOX_FRESH_ARTICHOKE_SLUGS,
  isEligibleFreshAddonSourceProduct,
  isEligibleJarCatalogSourceProduct,
} from './retail-product-eligibility';
import { resolveRetailProductGramaj } from './retail-jar-catalog';

describe('isEligibleJarCatalogSourceProduct', () => {
  it('includes tekli perakende kavanoz', () => {
    assert.equal(
      isEligibleJarCatalogSourceProduct({
        id: '1',
        slug: 'urun-domates-sos',
        name: 'Tek Lezzet Domates Sos',
        sales_channel: 'retail',
        is_active: true,
        category: { id: '1', slug: 'soslar-salcalar', name: 'Sos', sort_order: 1 },
      }),
      true
    );
  });

  it('excludes the 9 jar campaign pack from the custom box', () => {
    assert.equal(
      isEligibleJarCatalogSourceProduct({
        id: '1',
        slug: '9-kavanoz-lezzet-paketi',
        name: 'Tek Lezzet 9 Kavanoz Lezzet Paketi',
        sales_channel: 'retail',
        is_active: true,
        category: null,
      }),
      false
    );
  });

  it('excludes taze enginar slug from jar bulk', () => {
    assert.equal(
      isEligibleJarCatalogSourceProduct({
        id: '1',
        slug: 'urun-50-taze-enginar',
        name: '50 Adet Taze Enginar',
        sales_channel: 'retail',
        is_active: true,
        category: { id: '1', slug: 'taze-enginar', name: 'Taze', sort_order: 1 },
      }),
      false
    );
  });
});

describe('fresh addon eligibility', () => {
  it('lists four slugs', () => {
    assert.equal(CUSTOM_BOX_FRESH_ARTICHOKE_SLUGS.length, 4);
  });

  it('accepts only fresh slugs', () => {
    assert.equal(
      isEligibleFreshAddonSourceProduct({
        slug: 'urun-20-taze-enginar',
        sales_channel: 'retail',
        is_active: true,
      }),
      true
    );
  });
});

describe('resolveRetailProductGramaj', () => {
  it('reads labeled sections from description', () => {
    const gramaj = resolveRetailProductGramaj({
      content: null,
      unit_price_text: null,
      description: 'Net Ağırlık: 650 g\nSaklama: serin',
    });
    assert.equal(gramaj, '650 g');
  });
});