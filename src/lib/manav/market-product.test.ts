import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { parseAdminMarketFields } from './admin-fields';
import { isManavEnabled } from './is-manav-enabled';
import { marketBlockReason } from './market-product';
import { buildGa4PurchaseLinesFromSnapshot } from '@/lib/analytics/order-purchase-lines';
import { buildGa4PurchasePayload } from '@/lib/analytics/ga4-purchase';
import { getProductDetailPath } from '@/lib/products/product-detail-path';
import { isRetailStoreProduct } from '@/lib/products/retail-store';

const initialFlag = process.env.NEXT_PUBLIC_MANAV_ENABLED;

function setFlag(value: string | undefined) {
  if (value === undefined) delete process.env.NEXT_PUBLIC_MANAV_ENABLED;
  else process.env.NEXT_PUBLIC_MANAV_ENABLED = value;
}

describe('manav ürünleri', () => {
  beforeEach(() => setFlag('true'));
  afterEach(() => setFlag(initialFlag));

  it('anahtar yalnızca "true" iken açıktır, kapalıyken hiçbir ürün satılmaz', () => {
    const sellable = { is_active: true, is_available_today: true, price: 185 };
    for (const value of [undefined, '', 'false', '1']) {
      setFlag(value);
      assert.equal(isManavEnabled(), false);
      assert.equal(marketBlockReason(sellable), 'market_closed');
    }
    setFlag('true');
    assert.equal(marketBlockReason(sellable), null);
  });

  it('pasif, bugün olmayan ve fiyatsız ürünü satışa kapatır', () => {
    assert.equal(marketBlockReason({ is_active: false, price: 10 }), 'inactive');
    assert.equal(marketBlockReason({ is_available_today: false, price: 10 }), 'not_today');
    assert.equal(marketBlockReason({ price: 0 }), 'no_price');
    assert.equal(marketBlockReason({ is_active: true, is_available_today: true, price: 185 }), null);
  });

  it('perakende vitrine girmez ve pazar sayfasına bağlanır', () => {
    assert.equal(isRetailStoreProduct({ slug: 'nar', sales_channel: 'manav' }), false);
    assert.equal(
      getProductDetailPath({ slug: 'nar', sales_channel: 'manav' }),
      '/ayse-teyzenin-pazari'
    );
  });

  it('purchase olayında yalnızca manav satırına item_category ekler', () => {
    const lines = buildGa4PurchaseLinesFromSnapshot({
      retailLines: [
        { product_id: 'a', product_name: 'Nar', quantity: 1, unit_price: 100, sales_channel: 'manav' },
        { product_id: 'b', product_name: 'Kavanoz', quantity: 1, unit_price: 50, sales_channel: 'retail' },
      ],
      boxLines: [],
    });
    const payload = buildGa4PurchasePayload('order-1', 150, lines);
    assert.equal(payload?.items[0].item_category, 'manav');
    assert.equal('item_category' in payload!.items[1], false);
  });

  it('admin alanlarını doğrular, kanal gelmezse kayda dokunmaz', () => {
    assert.deepEqual(parseAdminMarketFields({}), { ok: true, fields: {} });
    assert.equal(parseAdminMarketFields({ sales_channel: 'campaign_995' }).ok, false);
    assert.equal(parseAdminMarketFields({ sales_channel: 'manav', market_section: 'et' }).ok, false);
    const valid = parseAdminMarketFields({
      sales_channel: 'manav',
      market_section: 'meyve',
      origin_type: 'bahce',
      unit_label: 'kg',
      swatch_color: '#A3242A',
      is_active: false,
    });
    assert.equal(valid.ok && valid.fields.is_active, false);
    assert.equal(valid.ok && valid.fields.is_available_today, true);
  });
});
