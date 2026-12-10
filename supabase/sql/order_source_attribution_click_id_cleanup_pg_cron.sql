-- Günlük click ID temizliği (order_source_attribution).
-- Uygulama bu job'ı çalıştırmaz; Supabase Dashboard veya pg_cron ile tanımlanır.
--
-- Korunan alanlar: kanal, UTM, kampanya/ad parametreleri, consent, record_status, captured_at.
-- Yalnızca ft_* ve lnd_* ham click ID alanları null yapılır.
-- Idempotent: süresi dolmuş ve zaten null satırlar etkilenmez.
--
-- Örnek zamanlama (her gün 03:30 UTC):
-- SELECT cron.schedule(
--   'order_source_attribution_click_id_cleanup',
--   '30 3 * * *',
--   $$ ... aşağıdaki UPDATE ... $$
-- );

UPDATE public.order_source_attribution
SET
  ft_gclid = NULL,
  ft_gbraid = NULL,
  ft_wbraid = NULL,
  ft_fbclid = NULL,
  lnd_gclid = NULL,
  lnd_gbraid = NULL,
  lnd_wbraid = NULL,
  lnd_fbclid = NULL,
  updated_at = now()
WHERE click_ids_expire_at IS NOT NULL
  AND click_ids_expire_at < now()
  AND (
    ft_gclid IS NOT NULL
    OR ft_gbraid IS NOT NULL
    OR ft_wbraid IS NOT NULL
    OR ft_fbclid IS NOT NULL
    OR lnd_gclid IS NOT NULL
    OR lnd_gbraid IS NOT NULL
    OR lnd_wbraid IS NOT NULL
    OR lnd_fbclid IS NOT NULL
  );