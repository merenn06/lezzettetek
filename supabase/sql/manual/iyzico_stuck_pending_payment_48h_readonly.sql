-- Salt okunur: Son 48 saatte NULL payment_status + pending_payment iyzico siparişleri
-- (callback .neq('paid') NULL bug'ından etkilenmiş olabilecek kayıtlar)
-- Production'da yalnızca SELECT; yazma yok.

SELECT
  o.id,
  o.created_at,
  o.status,
  o.payment_status,
  o.payment_method,
  o.total_price,
  o.iyzico_payment_id,
  o.payment_token IS NOT NULL AS has_payment_token,
  o.paid_at,
  o.payment_error_message
FROM public.orders o
WHERE o.payment_method = 'iyzico'
  AND o.status = 'pending_payment'
  AND (
    o.payment_status IS NULL
    OR o.payment_status = 'awaiting_payment'
  )
  AND o.created_at >= (now() - interval '48 hours')
ORDER BY o.created_at DESC;

-- iyzico_payment_id dolu ama hâlâ pending (güçlü aday: ödeme alındı, callback işleyemedi)
SELECT
  o.id,
  o.created_at,
  o.total_price,
  o.iyzico_payment_id,
  o.payment_status,
  o.payment_error_message
FROM public.orders o
WHERE o.payment_method = 'iyzico'
  AND o.status = 'pending_payment'
  AND o.iyzico_payment_id IS NOT NULL
  AND o.created_at >= (now() - interval '48 hours')
ORDER BY o.created_at DESC;