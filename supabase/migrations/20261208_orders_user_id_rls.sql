-- Production uyumlu: orders.user_id + RLS (audit 2026-02 — mevcut politika yok).
-- service_role yetkileri korunur; e-posta eşleştirmesi / veri silme yok.
-- Transaction içinde çalıştırın (Supabase SQL Editor: tek batch).

BEGIN;

-- ── 1) Sipariş sahipliği sütunu ──
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders (user_id);

COMMENT ON COLUMN public.orders.user_id IS
  'Doğrulanmış oturum açmış müşteri; misafir siparişlerinde NULL. Geçmiş siparişler için toplu backfill yapılmaz.';

-- ── 1b) GRANT listesindeki sütunlar production şemasında var mı? ──
DO $$
DECLARE
  v_missing text;
BEGIN
  SELECT string_agg(x.table_name || '.' || x.column_name, ', ' ORDER BY x.table_name, x.column_name)
  INTO v_missing
  FROM (
    VALUES
      ('orders', 'id'),
      ('orders', 'created_at'),
      ('orders', 'user_id'),
      ('orders', 'status'),
      ('orders', 'payment_method'),
      ('orders', 'total_price'),
      ('orders', 'shipping_fee'),
      ('orders', 'discount_amount'),
      ('orders', 'online_payment_discount_amount'),
      ('order_items', 'id'),
      ('order_items', 'order_id'),
      ('order_items', 'product_id'),
      ('order_items', 'quantity'),
      ('order_items', 'unit_price'),
      ('order_items', 'price'),
      ('order_items', 'line_type'),
      ('order_items', 'order_custom_box_id'),
      ('order_custom_boxes', 'id'),
      ('order_custom_boxes', 'order_id'),
      ('order_custom_boxes', 'label'),
      ('order_custom_boxes', 'final_price'),
      ('order_custom_boxes', 'capacity'),
      ('order_custom_boxes', 'discount_percent'),
      ('order_custom_boxes', 'subtotal_before_discount'),
      ('order_custom_boxes', 'discount_amount'),
      ('order_custom_box_lines', 'id'),
      ('order_custom_box_lines', 'order_custom_box_id'),
      ('order_custom_box_lines', 'display_name'),
      ('order_custom_box_lines', 'gramaj'),
      ('order_custom_box_lines', 'quantity'),
      ('order_custom_box_lines', 'unit_jar_price'),
      ('order_custom_box_lines', 'line_total')
  ) AS x(table_name, column_name)
  LEFT JOIN information_schema.columns c
    ON c.table_schema = 'public'
   AND c.table_name = x.table_name
   AND c.column_name = x.column_name
  WHERE c.column_name IS NULL;

  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Migration abort: şemada eksik sütun(lar): %', v_missing;
  END IF;
END $$;

-- ── 2) PUBLIC / anon / authenticated — tablo düzeyi (production: yalnızca service_role) ──
REVOKE ALL ON TABLE public.orders FROM PUBLIC;
REVOKE ALL ON TABLE public.orders FROM anon;
REVOKE ALL ON TABLE public.orders FROM authenticated;

REVOKE ALL ON TABLE public.order_items FROM PUBLIC;
REVOKE ALL ON TABLE public.order_items FROM anon;
REVOKE ALL ON TABLE public.order_items FROM authenticated;

REVOKE ALL ON TABLE public.order_custom_boxes FROM PUBLIC;
REVOKE ALL ON TABLE public.order_custom_boxes FROM anon;
REVOKE ALL ON TABLE public.order_custom_boxes FROM authenticated;

REVOKE ALL ON TABLE public.order_custom_box_lines FROM PUBLIC;
REVOKE ALL ON TABLE public.order_custom_box_lines FROM anon;
REVOKE ALL ON TABLE public.order_custom_box_lines FROM authenticated;

-- ── 3) Müşteri: yalnızca güvenli sütunlarda SELECT (RLS ile birlikte) ──
GRANT SELECT (
  id,
  created_at,
  user_id,
  status,
  payment_method,
  total_price,
  shipping_fee,
  discount_amount,
  online_payment_discount_amount
) ON public.orders TO authenticated;

GRANT SELECT (
  id,
  order_id,
  product_id,
  quantity,
  unit_price,
  price,
  line_type,
  order_custom_box_id
) ON public.order_items TO authenticated;

GRANT SELECT (
  id,
  order_id,
  label,
  final_price,
  capacity,
  discount_percent,
  subtotal_before_discount,
  discount_amount
) ON public.order_custom_boxes TO authenticated;

GRANT SELECT (
  id,
  order_custom_box_id,
  display_name,
  gramaj,
  quantity,
  unit_jar_price,
  line_total
) ON public.order_custom_box_lines TO authenticated;

-- ── 4) RLS ──
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_custom_boxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_custom_box_lines ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'orders' AND policyname = 'orders_customer_select_own'
  ) THEN
    CREATE POLICY orders_customer_select_own
      ON public.orders
      FOR SELECT
      TO authenticated
      USING (user_id IS NOT NULL AND user_id = auth.uid());
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'order_items' AND policyname = 'order_items_customer_select_own'
  ) THEN
    CREATE POLICY order_items_customer_select_own
      ON public.order_items
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.orders o
          WHERE o.id = order_items.order_id
            AND o.user_id IS NOT NULL
            AND o.user_id = auth.uid()
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'order_custom_boxes' AND policyname = 'order_custom_boxes_customer_select_own'
  ) THEN
    CREATE POLICY order_custom_boxes_customer_select_own
      ON public.order_custom_boxes
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.orders o
          WHERE o.id = order_custom_boxes.order_id
            AND o.user_id IS NOT NULL
            AND o.user_id = auth.uid()
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'order_custom_box_lines' AND policyname = 'order_custom_box_lines_customer_select_own'
  ) THEN
    CREATE POLICY order_custom_box_lines_customer_select_own
      ON public.order_custom_box_lines
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.order_custom_boxes b
          JOIN public.orders o ON o.id = b.order_id
          WHERE b.id = order_custom_box_lines.order_custom_box_id
            AND o.user_id IS NOT NULL
            AND o.user_id = auth.uid()
        )
      );
  END IF;
END $$;

COMMIT;