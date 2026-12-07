-- Kendi Lezzet Kutunu Oluştur — varsayılan PASİF (is_enabled = false).
-- Kutu indirim oranları başlangıçta %0 (admin panelden güncellenir).

SET lock_timeout = '5s';
SET statement_timeout = '120s';

-- Sipariş kaleminde kutu satırı için gizli yer tutucu (mevcut perakende ürünleri değiştirmez)
INSERT INTO public.products (
  id,
  name,
  slug,
  price,
  stock,
  description,
  image_url,
  sales_channel,
  is_active,
  sort_order
)
VALUES (
  'f8e3c2b1-4a5d-6e7f-8a9b-0c1d2e3f4a5b',
  'Özel Lezzet Kutusu (sistem)',
  'system-custom-box',
  0,
  99999,
  'Sipariş satırı yer tutucu — vitinde görünmez.',
  '/icon.png',
  'retail',
  false,
  99999
)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.custom_box_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  is_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.custom_box_settings (id, is_enabled)
VALUES (1, false)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.custom_box_sizes (
  id text PRIMARY KEY,
  capacity int NOT NULL CHECK (capacity > 0),
  discount_percent numeric(5, 2) NOT NULL CHECK (discount_percent >= 0 AND discount_percent <= 100),
  is_enabled boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  label text NOT NULL
);

INSERT INTO public.custom_box_sizes (id, capacity, discount_percent, is_enabled, sort_order, label)
VALUES
  ('jar_3', 3, 0, true, 1, '3 Kavanozluk Kutu'),
  ('jar_6', 6, 0, true, 2, '6 Kavanozluk Kutu'),
  ('jar_12', 12, 0, true, 3, '12 Kavanozluk Kutu')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.custom_box_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_enabled boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  display_name text NOT NULL,
  gramaj text,
  unit_jar_price numeric(12, 2) NOT NULL CHECK (unit_jar_price >= 0),
  image_url text,
  source_product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  uses_source_stock boolean NOT NULL DEFAULT true,
  dedicated_stock int,
  allowed_capacities int[] NOT NULL DEFAULT ARRAY[3, 6, 12],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_custom_box_products_enabled_sort
  ON public.custom_box_products (is_enabled, sort_order);

COMMENT ON COLUMN public.custom_box_products.source_product_id IS
  'Stok düşümü için bağlı perakende ürün. uses_source_stock=true ise products.stock kullanılır; aksi halde dedicated_stock.';
COMMENT ON COLUMN public.custom_box_products.uses_source_stock IS
  'Varsayılan true: ortak perakende stoku. Yalnızca bilinçli ayrı stok için false yapın.';

CREATE TABLE IF NOT EXISTS public.order_custom_boxes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  size_id text NOT NULL REFERENCES public.custom_box_sizes(id),
  capacity int NOT NULL,
  discount_percent numeric(5, 2) NOT NULL,
  subtotal_before_discount numeric(12, 2) NOT NULL,
  discount_amount numeric(12, 2) NOT NULL,
  final_price numeric(12, 2) NOT NULL,
  label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_custom_box_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_custom_box_id uuid NOT NULL REFERENCES public.order_custom_boxes(id) ON DELETE CASCADE,
  custom_box_product_id uuid,
  display_name text NOT NULL,
  gramaj text,
  image_url text,
  unit_jar_price numeric(12, 2) NOT NULL,
  quantity int NOT NULL CHECK (quantity > 0),
  line_total numeric(12, 2) NOT NULL,
  source_product_id uuid REFERENCES public.products(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_order_custom_boxes_order_id ON public.order_custom_boxes(order_id);

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS line_type text NOT NULL DEFAULT 'product';

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS order_custom_box_id uuid REFERENCES public.order_custom_boxes(id) ON DELETE SET NULL;

COMMENT ON TABLE public.custom_box_products IS 'Kutuya özel tek kavanoz fiyatları — perakende products.price değiştirilmez.';

-- RLS: yalnızca service_role (uygulama sunucu anahtarı). anon/authenticated doğrudan erişemez.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'custom_box_settings',
    'custom_box_sizes',
    'custom_box_products',
    'order_custom_boxes',
    'order_custom_box_lines'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM authenticated', t);
    EXECUTE format(
      'GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO service_role',
      t
    );
  END LOOP;
END $$;