# Tek Lezzet V2 — SQL çalışma sırası ve geri alma

Canlıda **yalnızca onay sonrası** ve **yedek alındıktan sonra** uygulanır. Bu repoda SQL'ler **çalıştırılmaz** (agent/CI).

## Önkoşullar

1. Migration `20260405` – `20260409` (kutu tabloları + `price_3/6/12` + maliyet ayarları).
2. `custom_box_migration_preflight.sql` salt okunur kontroller yeşil.
3. **995 kampanya** ve **taze enginar** fiyatları bu paketin dışında.

## Önerilen sıra

| Adım | Dosya | Ne yapar | Geri alma |
|------|--------|----------|-----------|
| 1 | `tek_lezzet_v2_custom_box_catalog_seed.sql` | 36 `custom_box_products` satırı (fiyatsız, pasif); stok 0 / 1L su kapalı | İlgili `source_product_id` satırlarını `DELETE` (sipariş/kutu verisi yoksa) |
| 2 | `tek_lezzet_v2_custom_box_tier_prices.sql` | 108 kutu birim fiyatı + 36 `target_net_amount` | Önceki `price_*` / `target_net_amount` değerlerini yedekten `UPDATE` |
| 3 | Admin: `custom_box_settings.is_enabled = true` (bilinçli) | Kutu vitrini | `is_enabled = false` |
| 4 *(canlı sonrası)* | `tek_lezzet_v2_retail_product_prices_post_go_live.sql` | 36 tekli `products.price` | `tek_lezzet_v2_retail_product_prices_rollback.sql` |
| 5 *(isteğe bağlı, paket vitrin)* | `tek_lezzet_v2_multipack_prices_minus_100_post_go_live.sql` | 35 çoklu paket −100 TL | `tek_lezzet_v2_multipack_prices_rollback.sql` |

Snapshot yenileme (go-live öncesi fiyat değiştiyse): `node scripts/generate-v2-price-rollback-sql.mjs`

**Not:** Adım 4 ile 5 sırası operasyona bağlı; tekli fiyatlar kutudan önce değişirse vitrin indirim yüzdeleri geçici sapar. Genelde önce kutu tier (2), sonra site go-live ile tekli (4), paket indirimi (5) tercih edilir.

## Doğrulama sayıları

- Katalog seed: **36** `source_product_id`
- Tier fiyat: **36** satır × **3** tier = **108** birim fiyat alanı
- Tekli perakende: **36** `products.id`
- Çoklu paket: **35** `products.id` (retail, aktif, çoklu paket kuralları)

## Geri alma ilkeleri

- Tüm dosyalar `BEGIN` / `COMMIT` içinde; hata → otomatik rollback.
- Üretimde geri alma için çalıştırma öncesi `SELECT` çıktılarını (before) CSV olarak saklayın.
- `products.stock` hiçbir dosyada güncellenmez.