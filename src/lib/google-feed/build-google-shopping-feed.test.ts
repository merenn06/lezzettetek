import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID } from '@/lib/custom-box/defaults';
import { buildGoogleShoppingFeed } from './build-google-shopping-feed';

describe('google shopping feed', () => {
  it('excludes custom box placeholder product', () => {
    const result = buildGoogleShoppingFeed(
      [
        {
          id: CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID,
          slug: 'custom-box-placeholder',
          name: 'Özel Kutu',
          price: 500,
          image_url: '/img.webp',
          stock: 99,
          sales_channel: 'retail',
        },
        {
          id: 'real-product',
          slug: 'garnitur',
          name: 'Garnitür',
          price: 200,
          image_url: '/g.webp',
          stock: 5,
          sales_channel: 'retail',
        },
      ],
      'https://lezzettetek.com'
    );

    assert.equal(result.includedCount, 1);
    assert.match(result.xml, /real-product/);
    assert.doesNotMatch(result.xml, new RegExp(CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID));
  });
});