-- Kutu satır snapshot (tekli referans fiyat) + sipariş ürün stok bayrakları (iade idempotency).
-- Çalıştırılmadan kod varsayılan değerlerle geri uyumludur.

SET lock_timeout = '5s';
SET statement_timeout = '120s';

ALTER TABLE public.order_custom_box_lines
  ADD COLUMN IF NOT EXISTS retail_unit_price numeric(12, 2);

COMMENT ON COLUMN public.order_custom_box_lines.retail_unit_price IS
  'Sipariş anındaki perakende tekli referans fiyat (products.price snapshot).';

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS product_stock_committed boolean NOT NULL DEFAULT false;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS product_stock_restored boolean NOT NULL DEFAULT false;