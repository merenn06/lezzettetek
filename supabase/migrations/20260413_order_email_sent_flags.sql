-- E-posta idempotency (canlıda migration sonrası aktif olur)
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS confirmation_email_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS shipping_email_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS admin_new_order_email_sent_at timestamptz;

COMMENT ON COLUMN public.orders.confirmation_email_sent_at IS 'Müşteri sipariş onay e-postası gönderim zamanı';
COMMENT ON COLUMN public.orders.shipping_email_sent_at IS 'Kargoya verildi bildirimi gönderim zamanı';
COMMENT ON COLUMN public.orders.admin_new_order_email_sent_at IS 'İşletme yeni sipariş bildirimi gönderim zamanı';