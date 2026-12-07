-- =============================================================================
-- ACİL GERİ ALMA — custom box + online payment discount migration paketi
-- Veri varsa DROP DURDURULUR (RAISE EXCEPTION). Önce preflight çalıştırın.
-- Bu script DESTRUCTIVE'dir; yalnızca bilinçli kullanın.
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '120s';

DO $$
DECLARE
  v_count bigint;
  v_tbl regclass;
BEGIN
  -- order_custom_boxes
  IF to_regclass('public.order_custom_boxes') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM public.order_custom_boxes' INTO v_count;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'ROLLBACK ABORT: order_custom_boxes has % row(s). Manual archive required.', v_count;
    END IF;
  END IF;

  IF to_regclass('public.order_custom_box_lines') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM public.order_custom_box_lines' INTO v_count;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'ROLLBACK ABORT: order_custom_box_lines has % row(s).', v_count;
    END IF;
  END IF;

  IF to_regclass('public.custom_box_products') IS NOT NULL THEN
    EXECUTE 'SELECT COUNT(*) FROM public.custom_box_products' INTO v_count;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'ROLLBACK ABORT: custom_box_products has % row(s). Truncate/export first if intended.', v_count;
    END IF;
  END IF;

  -- Sipariş kalemleri kutu referansı
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'order_items' AND column_name = 'order_custom_box_id'
  ) THEN
    EXECUTE $q$
      SELECT COUNT(*) FROM public.order_items
      WHERE order_custom_box_id IS NOT NULL
    $q$ INTO v_count;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'ROLLBACK ABORT: order_items references order_custom_box_id in % row(s).', v_count;
    END IF;
  END IF;

  -- Placeholder ürün siparişte kullanılmış mı
  IF to_regclass('public.order_items') IS NOT NULL
     AND to_regclass('public.products') IS NOT NULL THEN
    EXECUTE $q$
      SELECT COUNT(*) FROM public.order_items oi
      JOIN public.products p ON p.id = oi.product_id
      WHERE p.slug = 'system-custom-box'
         OR oi.product_id = 'f8e3c2b1-4a5d-6e7f-8a9b-0c1d2e3f4a5b'::uuid
    $q$ INTO v_count;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'ROLLBACK ABORT: placeholder product appears in % order_items row(s).', v_count;
    END IF;
  END IF;
END $$;

BEGIN;

DROP TABLE IF EXISTS public.order_custom_box_lines;
DROP TABLE IF EXISTS public.order_custom_boxes;

ALTER TABLE public.order_items DROP COLUMN IF EXISTS order_custom_box_id;
ALTER TABLE public.order_items DROP COLUMN IF EXISTS line_type;

DROP TABLE IF EXISTS public.custom_box_products;
DROP TABLE IF EXISTS public.custom_box_sizes;
DROP TABLE IF EXISTS public.custom_box_settings;

-- Placeholder: yalnızca hiç siparişe girmemişse
DO $$
DECLARE v_count bigint;
BEGIN
  IF to_regclass('public.products') IS NULL THEN
    RETURN;
  END IF;
  IF to_regclass('public.order_items') IS NOT NULL THEN
    EXECUTE $q$
      SELECT COUNT(*) FROM public.order_items
      WHERE product_id = 'f8e3c2b1-4a5d-6e7f-8a9b-0c1d2e3f4a5b'::uuid
    $q$ INTO v_count;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'ROLLBACK ABORT: cannot DELETE placeholder product — order_items reference exists.';
    END IF;
  END IF;
  DELETE FROM public.products
  WHERE id = 'f8e3c2b1-4a5d-6e7f-8a9b-0c1d2e3f4a5b'::uuid
    AND slug = 'system-custom-box';
END $$;

DROP FUNCTION IF EXISTS public.custom_box_deduct_stock(uuid, integer);
DROP FUNCTION IF EXISTS public.custom_box_restore_stock(uuid, integer);

DROP TABLE IF EXISTS public.online_payment_discount_settings;

ALTER TABLE public.orders DROP COLUMN IF EXISTS online_payment_discount_percent;
ALTER TABLE public.orders DROP COLUMN IF EXISTS online_payment_discount_amount;

COMMIT;