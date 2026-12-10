# Sipariş kaynak attribution (Faz 1)

## Feature flag

| Değişken | Ortam | Açıklama |
|----------|--------|----------|
| `ORDER_SOURCE_ATTRIBUTION_ENABLED=true` | Sunucu (runtime) | Checkout’ta DB yazımı |
| `NEXT_PUBLIC_ORDER_SOURCE_ATTRIBUTION_ENABLED=true` | Build | İstemci store + tracker |
| `NEXT_PUBLIC_ORDER_SOURCE_ATTRIBUTION_ALLOW_LOCALHOST=true` | Build | Yerel `next dev` test |

Client ve server flag birlikte açılmalıdır.

## Click ID cleanup (90 gün) — ZORUNLU (production)

| Veri | Retention |
|------|-----------|
| Ham click ID (`gclid`, `gbraid`, `wbraid`, `fbclid`) | En fazla **90 gün** (`click_ids_expire_at`) |
| Kanal, UTM, kampanya/ad alanları | Sipariş satırı ömrü boyunca |
| Tarayıcı store | **30 gün** |

1. Deploy sonrası `supabase/sql/order_source_attribution_click_id_cleanup_pg_cron.sql` ile pg_cron job oluşturun (günlük).
2. `supabase/sql/verify_order_source_attribution_cron.sql` ile job’ı doğrulayın.

`ft_*` / `lnd_*` click ID alanları null olur; raporlama alanları korunur. Job idempotent.

## Kayıt başarısız vs eksik kayıt (admin)

| Durum | Admin liste |
|--------|-------------|
| Satır yok | **Bilinmiyor** (eski sipariş veya özellik kapalı/tablo yok) |
| `record_status=persist_failed` | **Kayıt başarısız** (yalnızca DB'de bu statü varsa) |
| `record_status=consent_denied` | **İzin verilmedi** |

İlk insert başarısızsa sunucu `persist_failed` satırı yazar; tablo yoksa veya ikinci insert de düşerse satır oluşmaz → **Bilinmiyor** (yanlış “kayıt başarısız” gösterilmez).

## www / non-www

Attribution store `localStorage` origin'e bağlıdır. `www` ↔ apex geçişinde önceki touch kaybolabilir; production'da tek kanonik host kullanın (`NEXT_PUBLIC_SITE_URL` ile aynı).

## Retention

| Veri | Süre |
|------|------|
| Tarayıcı store (first / last non-direct) | 30 gün (`ATTRIBUTION_WINDOW_DAYS`) |
| Click ID alanları (DB) | `click_ids_expire_at` = kayıt + 90 gün |
| UTM / kanal özeti (DB) | Sipariş satırı kalıcı (backfill yok) |

### İzin geri çekme

- **Tarayıcı:** `setMarketingConsent('denied')` → `localStorage` attribution temizlenir (Meta çerezleriyle birlikte).
- **Sunucu:** Checkout anında zaten kaydedilmiş sipariş satırları değiştirilmez. Yeni siparişlerde `consent_denied` kaydı oluşur.
- **Periyodik temizlik:** Ham click ID’ler için günlük pg_cron job zorunludur (yukarıdaki “Click ID cleanup” bölümü).

## Google Ads URL parametreleri (statik UTM örneği)

```
utm_source=google&utm_medium=cpc&utm_campaign=satis_2026&utm_id={campaignid}&utm_content={adgroupid}&utm_term={keyword}
```

`gclid` / `gbraid` / `wbraid` auto-tagging ile gelir; ValueTrack `{campaignname}` kullanmayın.

## Meta Ads URL parametreleri (örnek)

```
utm_source=facebook&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_id={{campaign.id}}&utm_content={{adset.id}}&ad_id={{ad.id}}&adset_id={{adset.id}}&campaign_id={{campaign.id}}
```

`fbclid` tek başına sipariş kaynağı Meta Ads yapmaz.

## RLS doğrulama

`supabase/sql/verify_order_source_attribution_rls.sql` dosyasındaki sorguları migration sonrası çalıştırın.