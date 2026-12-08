# Telefon girişi + e-posta doğrulama geçiş planı

## Mevcut durum

- Telefon kaydı `p…@phone.lezzettetek.local` sentetik e-posta ile Supabase Auth kullanır.
- Uygulama sentetik adresi **gerçek e-posta doğrulaması saymaz** (`canLinkOrderToAuthenticatedUser` → sipariş `user_id` bağlamaz).
- Supabase Dashboard’da **Confirm email** açılırsa: sentetik adrese mail gitmez; telefon müşterileri `signInWithPassword` ile **bloklanabilir**.

## Hedef

E-posta doğrulamasını gerçek müşteriler için zorunlu kılarken **mevcut telefon hesaplarının girişini kesmemek**.

## Önerilen adımlar (production Auth ayarı öncesi)

1. **Staging dry-run:** Confirm email ON + 1 telefon test hesabı ile giriş/kayıt dene.
2. **Envanter:** `auth.users` içinde `@phone.lezzettetek.local` sayısı (salt okunur sorgu, manuel).
3. **Seçenek A — Kontrollü auto-confirm (tek seferlik):** Dashboard veya desteklenen admin script ile **yalnızca** sentetik e-postalı mevcut kullanıcıların `email_confirmed_at` doldurulması (telefon OTP’ye geçene kadar). Uygulama kodu otomatik doğrulama **yapmaz**.
4. **Seçenek B — Supabase Phone provider:** Uzun vadede sentetik e-postayı kaldırıp SMS OTP (ayrı proje fazı).
5. **Seçenek C — Ayrı “Confirm email” politikası:** Mümkünse yalnızca gerçek e-posta kayıtlarında zorunlu doğrulama (Supabase sürüm/ayar dokümantasyonu ile doğrula).

## Uygulama kodu (bu release)

- Telefon kaydına özel `email_confirmed_at` ataması **yok**.
- Sentetik e-posta ile sipariş sahipliği **yok** (`user_id` bağlanmaz).
- E-posta kaydında oturum, doğrulama öncesi **sonlandırılır** (gerçek e-posta).

## Rollback

Confirm email kapatma yalnızca geçici; güvenlik hedefleriyle çelişir. Tercih: Seçenek A ile telefon kullanıcılarını onaylı duruma alıp Confirm email açık tutmak.