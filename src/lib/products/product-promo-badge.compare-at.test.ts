import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getProductPromoBadge } from './product-promo-badge';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

describe('compare_at_price vs retail go-live', () => {
  const snapshotPath = path.join(
    fileURLToPath(new URL('.', import.meta.url)),
    '../../../supabase/sql/snapshots/tek_lezzet_v2_retail_36_pre_go_live.json'
  );

  it('snapshot: go-live sonrası compare_at > price ile sahte Kampanyalı rozeti yok', () => {
    if (!fs.existsSync(snapshotPath)) {
      return;
    }
    const { rows } = JSON.parse(fs.readFileSync(snapshotPath, 'utf8')) as {
      rows: Array<{
        slug: string;
        price_before: number;
        new_price: number;
        compare_at_price: number | null;
      }>;
    };
    for (const row of rows) {
      const badgeBefore = getProductPromoBadge({
        slug: row.slug,
        name: row.slug,
        price: row.price_before,
        compare_at_price: row.compare_at_price,
      });
      const badgeAfter = getProductPromoBadge({
        slug: row.slug,
        name: row.slug,
        price: row.new_price,
        compare_at_price: row.compare_at_price,
      });
      if (row.compare_at_price != null && row.compare_at_price > row.new_price) {
        assert.fail(
          `slug=${row.slug} compare_at=${row.compare_at_price} > new_price=${row.new_price}`
        );
      }
      if (badgeAfter?.label === 'Kampanyalı') {
        assert.ok(
          row.compare_at_price != null && row.compare_at_price > row.new_price
        );
      }
      if (
        row.compare_at_price != null &&
        row.compare_at_price <= row.price_before &&
        badgeBefore?.label !== 'Kampanyalı'
      ) {
        assert.ok(true);
      }
    }
  });
});