-- Online ödeme indirimi: max_discount_amount NULL = sınırsız üst sınır.
-- Mevcut satırlar ve sipariş snapshot'ları değiştirilmez (100 TL cap korunur).

SET lock_timeout = '5s';
SET statement_timeout = '120s';

ALTER TABLE public.online_payment_discount_settings
  ALTER COLUMN max_discount_amount DROP NOT NULL;

ALTER TABLE public.online_payment_discount_settings
  ALTER COLUMN max_discount_amount DROP DEFAULT;

COMMENT ON COLUMN public.online_payment_discount_settings.max_discount_amount IS
  'Sipariş başına maksimum online indirim (TL); NULL = sınırsız; 0 = indirim uygulanmaz (cap).';