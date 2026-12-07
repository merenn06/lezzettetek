-- Online ödeme indirimi: üst sınır ve minimum sepet (sipariş başına cap).
-- Canlı aktivasyon varsayılan kapalı kalır; mevcut siparişler etkilenmez.

SET lock_timeout = '5s';
SET statement_timeout = '120s';

ALTER TABLE public.online_payment_discount_settings
  ADD COLUMN IF NOT EXISTS max_discount_amount numeric(12, 2) NOT NULL DEFAULT 100;

ALTER TABLE public.online_payment_discount_settings
  ADD COLUMN IF NOT EXISTS min_cart_amount numeric(12, 2) NOT NULL DEFAULT 0;

ALTER TABLE public.online_payment_discount_settings
  DROP CONSTRAINT IF EXISTS online_payment_discount_max_non_negative;

ALTER TABLE public.online_payment_discount_settings
  ADD CONSTRAINT online_payment_discount_max_non_negative
  CHECK (max_discount_amount >= 0);

ALTER TABLE public.online_payment_discount_settings
  DROP CONSTRAINT IF EXISTS online_payment_discount_min_cart_non_negative;

ALTER TABLE public.online_payment_discount_settings
  ADD CONSTRAINT online_payment_discount_min_cart_non_negative
  CHECK (min_cart_amount >= 0);

COMMENT ON COLUMN public.online_payment_discount_settings.max_discount_amount IS
  'Sipariş başına maksimum online indirim (TL); ürün toplamına uygulanır, kargo hariç.';

COMMENT ON COLUMN public.online_payment_discount_settings.min_cart_amount IS
  'Online indirim için minimum ürün toplamı (TL); 0 = eşik yok.';