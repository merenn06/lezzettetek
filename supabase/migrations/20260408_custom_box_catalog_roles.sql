-- Faz 0–2: custom_box_products tek katalog kaynağı — rol, nullable kutu fiyatı, kaynak ürün tekilliği.

SET lock_timeout = '5s';
SET statement_timeout = '120s';

ALTER TABLE public.custom_box_products
  ADD COLUMN IF NOT EXISTS product_role text NOT NULL DEFAULT 'jar';

ALTER TABLE public.custom_box_products
  DROP CONSTRAINT IF EXISTS custom_box_products_product_role_check;

ALTER TABLE public.custom_box_products
  ADD CONSTRAINT custom_box_products_product_role_check
  CHECK (product_role IN ('jar', 'fresh_addon'));

ALTER TABLE public.custom_box_products
  ADD COLUMN IF NOT EXISTS counts_toward_box_capacity boolean NOT NULL DEFAULT true;

-- Kutuya özel fiyat henüz girilmemiş satırlar vitrinde görünür; satın alınamaz (uygulama katmanı).
ALTER TABLE public.custom_box_products
  ALTER COLUMN unit_jar_price DROP NOT NULL;

COMMENT ON COLUMN public.custom_box_products.product_role IS
  'jar: kavanoz kutu kapasitesi; fresh_addon: ileride ayrı order_items olarak sepete gider.';

COMMENT ON COLUMN public.custom_box_products.counts_toward_box_capacity IS
  'false ise kutu 3/6/12 kapasitesine ve kutu indirimine dahil edilmez.';

CREATE UNIQUE INDEX IF NOT EXISTS custom_box_products_source_product_id_unique
  ON public.custom_box_products (source_product_id)
  WHERE source_product_id IS NOT NULL;

-- fresh_addon satırları varsayılan olarak kapasite dışı
UPDATE public.custom_box_products
SET counts_toward_box_capacity = false
WHERE product_role = 'fresh_addon';