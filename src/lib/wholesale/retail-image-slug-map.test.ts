import { describe, expect, it } from 'vitest';
import {
  mergeWholesaleWithRetailImages,
  WHOLESALE_TO_RETAIL_IMAGE_SLUG,
} from './retail-image-slug-map';
import type { Product } from '@/types/product';

function mockProduct(partial: Partial<Product> & Pick<Product, 'id' | 'slug' | 'name'>): Product {
  return {
    price: 0,
    compare_at_price: null,
    stock: 0,
    description: '',
    content: null,
    origin: null,
    unit_price_text: null,
    created_at: '',
    updated_at: '',
    is_wholesale: false,
    image_url: '',
    image_url_2: null,
    ...partial,
  };
}

describe('WHOLESALE_TO_RETAIL_IMAGE_SLUG', () => {
  it('covers all known wholesale catalog slugs', () => {
    const wholesaleSlugs = Object.keys(WHOLESALE_TO_RETAIL_IMAGE_SLUG);
    expect(wholesaleSlugs.length).toBe(19);
  });
});

describe('mergeWholesaleWithRetailImages', () => {
  it('applies retail image URLs without copying storage paths', () => {
    const wholesale = [
      mockProduct({
        id: 'w1',
        slug: 'toptan-borulce',
        name: 'Urla Ev Yapımı Börülce',
        image_url: 'https://old/koli.webp',
        is_wholesale: true,
      }),
    ];
    const retail = [
      mockProduct({
        id: 'r1',
        slug: 'urun-borulce',
        name: 'Tek Lezzet Börülce',
        image_url: 'https://retail/single.webp',
        image_url_2: 'https://retail/single-2.webp',
      }),
    ];

    const { products } = mergeWholesaleWithRetailImages(wholesale, retail);
    expect(products[0].image_url).toBe('https://retail/single.webp');
    expect(products[0].image_url_2).toBe('https://retail/single-2.webp');
    expect(products[0].slug).toBe('toptan-borulce');
  });
});