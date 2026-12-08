# Güvenli sipariş sahiplenme (gelecek adım)

Migration `20261208_orders_user_id_rls` geçmiş siparişlere **otomatik e-posta eşleştirmesi yapmaz**.
`user_id IS NULL` olan misafir / eski siparişler hesap sayfasında görünmez.

## Önerilen sahiplenme akışı (ayrı feature)

1. Kullanıcı **e-postası doğrulanmış** oturumda `/account/siparisler/sahiplen` benzeri bir akışa girer.
2. Sipariş no + **checkout’ta kullanılan e-posta** + `paymentAccessToken` (veya tek kullanımlık claim kodu) istenir.
3. Sunucu (service role):
   - Sipariş `user_id IS NULL` olmalı.
   - Token doğrulanmalı.
   - Oturum e-postası (gerçek, sentetik telefon adresi değil) sipariş `email` / `customer_email` ile eşleşmeli.
   - `UPDATE orders SET user_id = auth.uid()` tek seferlik.
4. Zaten başka `user_id` bağlı siparişler claim edilemez.

Bu plan misafir checkout’u bozmaz; thank-you `access` token mevcut müşteri kanıtı olarak kullanılabilir.