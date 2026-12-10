# Kampanya URL parametreleri (Aralık 2026)

Final URL sonuna eklenecek sorgu dizisi. `?` varsa `&` ile devam edin. **Auto-tagging açık kalsın** (`gclid` / `gbraid` / `wbraid` ayrı gelir).

## Google Ads

### Performance Max — Perakende Aralık 2026 (`24606273318`)

Performance Max’te Search ile aynı `{adgroupid}` / `{creative}` her zaman dolmaz; yalnızca [Google ValueTrack](https://support.google.com/google-ads/answer/6305348) ile uyumlu alanlar. `{assetgroupid}` Performance Max raporlama bağlamında desteklenir; boş gelirse URL yine geçerlidir.

```
utm_source=google&utm_medium=cpc&utm_campaign=pmax_perakende_aralik_2026&utm_id=24606273318&campaign_id={campaignid}&network={network}&device={device}&placement={placement}&assetgroup_id={assetgroupid}
```

### Arama — Aralık 2026 (`24611181107`)

```
utm_source=google&utm_medium=cpc&utm_campaign=arama_perakende_aralik_2026&utm_id=24611181107&campaign_id={campaignid}&adgroup_id={adgroupid}&ad_id={creative}&utm_content={adgroupid}&utm_term={keyword}&network={network}&device={device}&matchtype={matchtype}
```

### Toptan satış — Aralık 2026 (`24610556303`)

```
utm_source=google&utm_medium=cpc&utm_campaign=toptan_satis_aralik_2026&utm_id=24610556303&campaign_id={campaignid}&adgroup_id={adgroupid}&ad_id={creative}&network={network}&device={device}
```

Kampanya adları birbirinden farklıdır; statik `utm_campaign` değerleri yukarıdaki gibi sabitlenmiştir ( `{campaignname}` kullanılmaz).

## Meta Ads

Dinamik parametreler [Meta URL parametreleri](https://www.facebook.com/business/help/952192354843755) ile uyumludur. `utm_source` için `{{site_source_name}}` kullanın; Facebook ve Instagram ayrımı platformdan gelir (tüm trafiği `facebook` yazmayın).

```
utm_source={{site_source_name}}&utm_medium=paid_social&campaign_id={{campaign.id}}&campaign_name={{campaign.name}}&adset_id={{adset.id}}&adset_name={{adset.name}}&ad_id={{ad.id}}&ad_name={{ad.name}}&placement={{placement}}&site_source_name={{site_source_name}}
```

Örnek `site_source_name`: `fb`, `ig` (Meta’nın döndürdüğü değer).

## WhatsApp site girişi (sipariş kaynağı)

Sitedeki WhatsApp **buton tıklaması** kaynak değiştirmez. Yalnızca kampanya linklerinde:

```
utm_source=whatsapp&utm_medium=messaging&utm_campaign=...
```