# Nginx — kanonik host salt okunur kontrol (attribution www/non-www)

`localStorage` origin’e bağlıdır; apex ↔ www geçişinde attribution store sıfırlanabilir. Production’da tek kanonik host (ör. `www.lezzettetek.com`) önerilir.

Sunucuda **salt okunur** kontrol (ayar değiştirmeden):

```bash
# Aktif site config dosyalarını listele
sudo nginx -T 2>/dev/null | grep -E 'server_name|listen |return 301|rewrite' | head -80

# lezzettetek server blokları
sudo nginx -T 2>/dev/null | grep -A3 -B1 'lezzettetek'

# HTTP→HTTPS ve apex→www yönlendirmesi var mı?
sudo nginx -T 2>/dev/null | grep -E 'return 301.*www\.lezzettetek|return 301.*https'

# Varsayılan PM2 uygulama dizini (env örneği)
grep -E '^NEXT_PUBLIC_SITE_URL=' /var/www/lezzettetek/.env.production 2>/dev/null || true
```

Beklenti: ziyaretçi her zaman `NEXT_PUBLIC_SITE_URL` ile aynı host’a yönlendirilir.