-- Online ödeme (iyzico) indirimi — discount_percent seed %3; is_enabled ve live_activated kapalı.

SET lock_timeout = '5s';
SET statement_timeout = '120s';

CREATE TABLE IF NOT EXISTS public.online_payment_discount_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  is_enabled boolean NOT NULL DEFAULT false,
  discount_percent numeric(5,2) NOT NULL DEFAULT 3,
  live_activated boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.online_payment_discount_settings (id, is_enabled, discount_percent, live_activated)
VALUES (1, false, 3, false)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS online_payment_discount_amount numeric(12,2) DEFAULT 0;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS online_payment_discount_percent numeric(5,2);

ALTER TABLE public.online_payment_discount_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.online_payment_discount_settings FROM PUBLIC;
REVOKE ALL ON TABLE public.online_payment_discount_settings FROM anon;
REVOKE ALL ON TABLE public.online_payment_discount_settings FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.online_payment_discount_settings TO service_role;