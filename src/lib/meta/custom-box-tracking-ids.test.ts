import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  metaContentIdsFromCustomBoxLines,
  metaUniqueContentIds,
} from './custom-box-tracking-ids';

describe('meta custom box catalog ids', () => {
  it('uses source_product_id not custom_box_products.id', () => {
    const ids = metaContentIdsFromCustomBoxLines([
      {
        boxProductId: 'cbp-garnitur',
        sourceProductId: 'prod-garnitur',
        quantity: 2,
      },
      {
        boxProductId: 'cbp-enginar',
        sourceProductId: 'prod-enginar',
        quantity: 1,
      },
    ]);
    assert.deepEqual(metaUniqueContentIds(ids).sort(), [
      'prod-enginar',
      'prod-garnitur',
    ]);
    assert.equal(ids.filter((id) => id === 'prod-garnitur').length, 2);
  });

  it('skips lines without source_product_id', () => {
    const ids = metaContentIdsFromCustomBoxLines([
      { boxProductId: 'cbp-only', quantity: 3 },
    ]);
    assert.equal(ids.length, 0);
  });
});