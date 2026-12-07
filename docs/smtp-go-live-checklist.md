# Tek Lezzet — SMTP canlıya geçiş kontrol listesi

Bu belge yalnızca operasyon rehberidir; DNS veya sunucuda otomatik değişiklik yapmaz.

## Ortam değişkenleri (PM2 / `.env`)

Zorunlu (sipariş e-postaları — Nodemailer):

| Değişken | Açıklama |
|----------|----------|
| `SMTP_HOST` | Sağlayıcı SMTP sunucusu |
| `SMTP_PORT` | `587` (STARTTLS) veya `465` (SSL) |
| `SMTP_USER` | SMTP kullanıcı adı |
| `SMTP_PASS` | SMTP şifresi (repoda/logda göstermeyin) |
| `MAIL_FROM` | Gönderen adresi (`Tek Lezzet <siparis@lezzettetek.com>` formatı önerilir) |
| `SMTP_SECURE` | İsteğe bağlı: `true` / `false`. Boş bırakılırsa port 465→true, 587→false |

İsteğe bağlı:

| Değişken | Açıklama |
|----------|----------|
| `ORDER_NOTIFY_EMAIL` | Yeni sipariş işletme bildirimi (virgülle çoklu) |
| `ADMIN_EMAIL` | Yedek bildirim adresi |
| `HAVALE_BANK_NAME` / `HAVALE_ACCOUNT_HOLDER` / `HAVALE_IBAN` | Havale e-postasında banka bloğu (üçü birden dolu olmalı) |
| `HAVALE_PAYMENT_NOTE` | Havale açıklama notu |
| `NEXT_PUBLIC_SITE_URL` | E-posta logo ve linkler (`https://lezzettetek.com`) |

İletişim formu ayrı kanal: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CONTACT_NOTIFY_EMAIL`.

### PM2

Repoda `ecosystem.config.js` yoksa env’ler sunucuda `pm2 start` veya `--update-env` ile yüklenmeli:

```bash
pm2 env <app-id> | grep SMTP
pm2 describe <app-name>
```

## Ubuntu sunucudan bağlantı testi

```bash
# Port erişimi (örnek 587)
nc -vz smtp.ornek-saglayici.com 587

# STARTTLS (587)
openssl s_client -connect smtp.ornek-saglayici.com:587 -starttls smtp </dev/null

# SSL (465)
openssl s_client -connect smtp.ornek-saglayici.com:465 </dev/null
```

Uygulama logları: `[smtp] configured=...`, `[order-email] confirmation sent`, `[smtp] send failed`.

## 465 vs 587

| Port | `secure` | Not |
|------|----------|-----|
| 465 | `true` | Implicit TLS |
| 587 | `false` | STARTTLS (Nodemailer varsayılanı) |

Yanlış eşleşme (ör. 587 + `SMTP_SECURE=true`) kimlik doğrulama veya bağlantı hatasına yol açar.

## DNS ve teslim edilebilirlik

1. **SPF** — Gönderen IP / SMTP sağlayıcısı `lezzettetek.com` TXT kaydında yetkili olmalı.
2. **DKIM** — Sağlayıcının verdiği selector/CNAME veya TXT kayıtları.
3. **DMARC** — `_dmarc.lezzettetek.com` ile politika (önce `p=none` izleme, sonra sıkılaştırma).
4. **Gönderen doğrulama** — `MAIL_FROM` alan adı ile SPF/DKIM hizalı olmalı.
5. **Spam riski** — Yeni IP, eksik DKIM/DMARC, alıcıya test etmeden toplu gönderim riski artırır.

## Veritabanı

Migration `20260413_order_email_sent_flags.sql` canlıda uygulandığında tekrarlı callback / yenileme ile aynı onay e-postasının gitmesi engellenir. Migration öncesi kod yine çalışır; idempotency sütunları yoksa uyarı loglanır.

## Manuel yeniden gönderim

Admin panelinde e-posta durumu / yeniden gönder düğmesi **şu an yok**. Gerekirse `dispatchCustomerOrderConfirmation(orderId, { skipIdempotency: true })` için admin API eklenebilir.