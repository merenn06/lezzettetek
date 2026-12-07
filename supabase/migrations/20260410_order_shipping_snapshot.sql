-- Müşteriden tahsil edilen kargo bedeli (sipariş anı snapshot).
-- Geçmiş kayıtlar NULL kalır; backfill yapılmaz.

SET lock_timeout = '5s';
SET statement_timeout = '120s';

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS shipping_fee numeric(12, 2);

ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_shipping_fee_non_negative;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_shipping_fee_non_negative
  CHECK (shipping_fee IS NULL OR shipping_fee >= 0);

COMMENT ON COLUMN public.orders.shipping_fee IS
  'Müşteriden tahsil edilen perakende kargo bedeli (0 veya 100 TL snapshot). NULL: migration öncesi siparişler; Yurtiçi operasyonel maliyet değildir.';