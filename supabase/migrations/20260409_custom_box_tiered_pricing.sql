-- Kutu boyutuna göre birim fiyatlar + maliyet ayarları (canlıda onay sonrası uygulanır).

SET lock_timeout = '5s';
SET statement_timeout = '120s';

ALTER TABLE public.custom_box_products
  ADD COLUMN IF NOT EXISTS price_3 numeric(12, 2) CHECK (price_3 IS NULL OR price_3 >= 0);

ALTER TABLE public.custom_box_products
  ADD COLUMN IF NOT EXISTS price_6 numeric(12, 2) CHECK (price_6 IS NULL OR price_6 >= 0);

ALTER TABLE public.custom_box_products
  ADD COLUMN IF NOT EXISTS price_12 numeric(12, 2) CHECK (price_12 IS NULL OR price_12 >= 0);

ALTER TABLE public.custom_box_products
  ADD COLUMN IF NOT EXISTS target_net_amount numeric(12, 2) CHECK (target_net_amount IS NULL OR target_net_amount >= 0);

COMMENT ON COLUMN public.custom_box_products.price_3 IS '3''lü kutuda kavanoz başına satış fiyatı (₺).';
COMMENT ON COLUMN public.custom_box_products.price_6 IS '6''lı kutuda kavanoz başına satış fiyatı (₺).';
COMMENT ON COLUMN public.custom_box_products.price_12 IS '12''li kutuda kavanoz başına satış fiyatı (₺).';
COMMENT ON COLUMN public.custom_box_products.target_net_amount IS 'Admin hedef kalan tutar (₺) — adet ile çarpılır.';

CREATE TABLE IF NOT EXISTS public.custom_box_cost_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  ad_expense_percent numeric(5, 2) NOT NULL DEFAULT 15,
  other_expense_percent numeric(5, 2) NOT NULL DEFAULT 10,
  packaging_single numeric(12, 2) NOT NULL DEFAULT 25,
  packaging_3 numeric(12, 2) NOT NULL DEFAULT 40,
  packaging_6 numeric(12, 2) NOT NULL DEFAULT 60,
  packaging_12 numeric(12, 2) NOT NULL DEFAULT 100,
  shipping_prepaid_single numeric(12, 2) NOT NULL DEFAULT 135,
  shipping_prepaid_3 numeric(12, 2) NOT NULL DEFAULT 140,
  shipping_prepaid_6 numeric(12, 2) NOT NULL DEFAULT 170,
  shipping_prepaid_12 numeric(12, 2) NOT NULL DEFAULT 220,
  shipping_cod_single numeric(12, 2) NOT NULL DEFAULT 180,
  shipping_cod_3 numeric(12, 2) NOT NULL DEFAULT 210,
  shipping_cod_6 numeric(12, 2) NOT NULL DEFAULT 240,
  shipping_cod_12 numeric(12, 2) NOT NULL DEFAULT 300,
  customer_shipping_fee numeric(12, 2) NOT NULL DEFAULT 100,
  free_shipping_threshold numeric(12, 2) NOT NULL DEFAULT 1990,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.custom_box_cost_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.custom_box_cost_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.custom_box_cost_settings FROM PUBLIC;
REVOKE ALL ON TABLE public.custom_box_cost_settings FROM anon;
REVOKE ALL ON TABLE public.custom_box_cost_settings FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.custom_box_cost_settings TO service_role;