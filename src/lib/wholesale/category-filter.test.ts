import { describe, expect, it } from 'vitest';
import {
  productMatchesWholesaleCategory,
  resolveWholesaleCategory,
} from './category-filter';

describe('resolveWholesaleCategory', () => {
  it('maps known wholesale slugs explicitly', () => {
    expect(resolveWholesaleCategory({ slug: 'enginar-100-adet', name: 'Enginar 100 Adet' })).toBe(
      'taze-enginar'
    );
    expect(
      resolveWholesaleCategory({
        slug: 'buyuk-sapli-enginar-kalbi-3-koli-36-adet',
        name: 'Büyük Saplı Enginar Kalbi',
      })
    ).toBe('enginar-kalpleri');
    expect(
      resolveWholesaleCategory({
        slug: 'domates-sos-3-koli-36-adet',
        name: 'Ev Yapımı Domates Sosu',
      })
    ).toBe('soslar-salcalar');
  });

  it('filters by resolved category', () => {
    const product = { slug: 'toptan-borulce', name: 'Urla Ev Yapımı Börülce' };
    expect(productMatchesWholesaleCategory(product, 'egenin-zengin-mutfagi')).toBe(true);
    expect(productMatchesWholesaleCategory(product, 'tursular')).toBe(false);
  });
});