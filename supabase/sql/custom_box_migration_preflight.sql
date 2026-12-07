-- =============================================================================
-- Custom box + online payment discount — salt okunur ön kontrol
-- Eksik tablolara parse-time referans YOK; veri sayımları yalnızca EXECUTE ile.
-- SQL Editor: tek seferde çalıştırın → son SELECT sonuçları okuyun.
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '60s';
-- Not: Yalnızca geçici _migration_preflight tablosuna yazar; public veride DML yok.

CREATE TEMP TABLE IF NOT EXISTS _migration_preflight (
  ord int NOT NULL,
  check_id text NOT NULL,
  status text NOT NULL,
  detail text NOT NULL
) ON COMMIT DROP;

TRUNCATE _migration_preflight;

-- ── 1) Tablolar (yalnızca information_schema) ──
INSERT INTO _migration_preflight (ord, check_id, status, detail)
SELECT 10, 'tables.custom_box_settings',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'custom_box_settings'
  ) THEN 'ok' ELSE 'missing' END,
  'custom_box_settings';

INSERT INTO _migration_preflight
SELECT 11, 'tables.custom_box_sizes',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'custom_box_sizes'
  ) THEN 'ok' ELSE 'missing' END,
  'custom_box_sizes';

INSERT INTO _migration_preflight
SELECT 12, 'tables.custom_box_products',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'custom_box_products'
  ) THEN 'ok' ELSE 'missing' END,
  'custom_box_products';

INSERT INTO _migration_preflight
SELECT 13, 'tables.order_custom_boxes',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'order_custom_boxes'
  ) THEN 'ok' ELSE 'missing' END,
  'order_custom_boxes';

INSERT INTO _migration_preflight
SELECT 14, 'tables.online_payment_discount_settings',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'online_payment_discount_settings'
  ) THEN 'ok' ELSE 'missing' END,
  'online_payment_discount_settings';

-- ── 2) Kolonlar ──
INSERT INTO _migration_preflight
SELECT 20, 'columns.order_items.line_type',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'order_items' AND column_name = 'line_type'
  ) THEN 'ok' ELSE 'missing' END,
  'order_items.line_type';

INSERT INTO _migration_preflight
SELECT 21, 'columns.order_items.order_custom_box_id',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'order_items' AND column_name = 'order_custom_box_id'
  ) THEN 'ok' ELSE 'missing' END,
  'order_items.order_custom_box_id';

INSERT INTO _migration_preflight
SELECT 22, 'columns.orders.online_payment_discount_amount',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'online_payment_discount_amount'
  ) THEN 'ok' ELSE 'missing' END,
  'orders.online_payment_discount_amount';

INSERT INTO _migration_preflight
SELECT 23, 'columns.custom_box_products.product_role',
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'custom_box_products' AND column_name = 'product_role'
  ) THEN 'ok' ELSE 'missing' END,
  'custom_box_products.product_role';

INSERT INTO _migration_preflight
SELECT 24, 'columns.custom_box_products.unit_jar_price_nullable',
  CASE WHEN NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'custom_box_products' AND column_name = 'unit_jar_price'
  ) THEN 'skip'
  WHEN EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'custom_box_products'
      AND column_name = 'unit_jar_price' AND is_nullable = 'YES'
  ) THEN 'ok'
  ELSE 'warn_still_not_null' END,
  COALESCE((
    SELECT is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'custom_box_products' AND column_name = 'unit_jar_price'
  ), 'n/a');

-- ── 3) RPC varlığı ──
INSERT INTO _migration_preflight
SELECT 30, 'rpc.custom_box_deduct_stock',
  CASE WHEN EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'custom_box_deduct_stock'
  ) THEN 'ok' ELSE 'missing' END,
  'custom_box_deduct_stock';

INSERT INTO _migration_preflight
SELECT 31, 'rpc.custom_box_restore_stock',
  CASE WHEN EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'custom_box_restore_stock'
  ) THEN 'ok' ELSE 'missing' END,
  'custom_box_restore_stock';

-- ── 4) Unique index ──
INSERT INTO _migration_preflight
SELECT 40, 'index.cbp_source_product_unique',
  CASE WHEN EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'custom_box_products'
      AND indexname = 'custom_box_products_source_product_id_unique'
  ) THEN 'ok' ELSE 'missing' END,
  'custom_box_products_source_product_id_unique';

-- ── 5) uses_source_stock column default ──
INSERT INTO _migration_preflight
SELECT 45, 'columns.custom_box_products.uses_source_stock_default',
  CASE WHEN NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'custom_box_products' AND column_name = 'uses_source_stock'
  ) THEN 'skip'
  WHEN EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'custom_box_products'
      AND column_name = 'uses_source_stock'
      AND column_default LIKE '%true%'
  ) THEN 'ok'
  ELSE 'warn_not_true_default' END,
  COALESCE((
    SELECT column_default FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'custom_box_products' AND column_name = 'uses_source_stock'
  ), 'n/a');

-- ── 6) Dinamik veri kontrolleri (tablo yoksa atlanır) ──
DO $$
DECLARE
  v_cnt int;
  v_detail text;
  v_status text;
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'products'
  ) THEN
  EXECUTE $q$
    SELECT COUNT(*)::int FROM public.products
    WHERE slug = 'system-custom-box'
  $q$ INTO v_cnt;
    v_status := CASE
      WHEN v_cnt = 0 THEN 'ok'
      WHEN v_cnt = 1 THEN 'info_present'
      ELSE 'risk_duplicate_slug'
    END;
    INSERT INTO _migration_preflight VALUES (50, 'data.placeholder_slug_system_custom_box', v_status, v_cnt::text);

    EXECUTE $q$
      SELECT COUNT(*)::int FROM public.products
      WHERE id = 'f8e3c2b1-4a5d-6e7f-8a9b-0c1d2e3f4a5b'::uuid
    $q$ INTO v_cnt;
    v_status := CASE
      WHEN v_cnt = 0 THEN 'ok'
      WHEN v_cnt = 1 THEN 'info_present'
      ELSE 'risk_duplicate_id'
    END;
    INSERT INTO _migration_preflight VALUES (51, 'data.placeholder_uuid_f8e3c2b1', v_status, v_cnt::text);

    EXECUTE $q$
      SELECT COUNT(*)::int FROM public.products
      WHERE id = 'f8e3c2b1-4a5d-6e7f-8a9b-0c1d2e3f4a5b'::uuid
        AND slug = 'system-custom-box'
    $q$ INTO v_cnt;
    v_status := CASE WHEN v_cnt = 1 THEN 'ok' WHEN v_cnt = 0 THEN 'warn_mismatch_or_absent' ELSE 'risk' END;
    INSERT INTO _migration_preflight VALUES (52, 'data.placeholder_uuid_and_slug_match', v_status, v_cnt::text);
  ELSE
    INSERT INTO _migration_preflight VALUES
      (50, 'data.placeholder_slug_system_custom_box', 'skip', 'products table missing'),
      (51, 'data.placeholder_uuid_f8e3c2b1', 'skip', 'products table missing'),
      (52, 'data.placeholder_uuid_and_slug_match', 'skip', 'products table missing');
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'custom_box_products'
  ) THEN
    EXECUTE $q$
      SELECT COUNT(*)::int FROM (
        SELECT source_product_id FROM public.custom_box_products
        WHERE source_product_id IS NOT NULL
        GROUP BY source_product_id HAVING COUNT(*) > 1
      ) d
    $q$ INTO v_cnt;
    v_status := CASE WHEN v_cnt = 0 THEN 'ok' ELSE 'risk' END;
    INSERT INTO _migration_preflight VALUES (53, 'conflict.cbp_duplicate_source_product_id', v_status, v_cnt::text || ' duplicate group(s)');
  ELSE
    INSERT INTO _migration_preflight VALUES (53, 'conflict.cbp_duplicate_source_product_id', 'skip', 'custom_box_products missing');
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'custom_box_sizes'
  ) THEN
    EXECUTE $q$
      SELECT COALESCE(string_agg(id || '=' || discount_percent::text, ', ' ORDER BY sort_order), '')
      FROM public.custom_box_sizes
    $q$ INTO v_detail;
    INSERT INTO _migration_preflight VALUES (60, 'data.custom_box_sizes_discounts', 'info', v_detail);
  ELSE
    INSERT INTO _migration_preflight VALUES (60, 'data.custom_box_sizes_discounts', 'skip', 'table missing');
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'custom_box_settings'
  ) THEN
    EXECUTE $q$
      SELECT COALESCE((SELECT is_enabled::text FROM public.custom_box_settings WHERE id = 1 LIMIT 1), 'no_row')
    $q$ INTO v_detail;
    v_status := CASE WHEN v_detail = 'false' OR v_detail = 'no_row' THEN 'ok' ELSE 'warn_enabled' END;
    INSERT INTO _migration_preflight VALUES (61, 'data.custom_box_settings.is_enabled', v_status, v_detail);
  ELSE
    INSERT INTO _migration_preflight VALUES (61, 'data.custom_box_settings.is_enabled', 'skip', 'table missing');
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'online_payment_discount_settings'
  ) THEN
    EXECUTE $q$
      SELECT format('enabled=%s live=%s pct=%s',
        is_enabled, live_activated, discount_percent)
      FROM public.online_payment_discount_settings WHERE id = 1 LIMIT 1
    $q$ INTO v_detail;
    v_status := CASE WHEN v_detail LIKE 'enabled=f%' AND v_detail LIKE '%live=f%' THEN 'ok' ELSE 'warn' END;
    INSERT INTO _migration_preflight VALUES (62, 'data.online_payment_discount_settings', v_status, COALESCE(v_detail, 'no_row'));
  ELSE
    INSERT INTO _migration_preflight VALUES (62, 'data.online_payment_discount_settings', 'skip', 'table missing');
  END IF;
END $$;

-- ── 7) RPC EXECUTE yetkileri (PUBLIC, anon, authenticated) ──
INSERT INTO _migration_preflight (ord, check_id, status, detail)
SELECT 70, 'rpc_acl.' || p.proname,
  CASE
    WHEN p.oid IS NULL THEN 'missing'
    WHEN priv.public_execute OR priv.anon_execute OR priv.auth_execute THEN 'risk'
    ELSE 'ok'
  END,
  COALESCE(priv.grant_summary, 'function not found')
FROM (VALUES ('custom_box_deduct_stock'), ('custom_box_restore_stock')) AS expected(proname)
LEFT JOIN pg_proc p ON p.proname = expected.proname
  AND p.pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
LEFT JOIN LATERAL (
  SELECT
    bool_or(acl.grantee = 0 AND acl.privilege_type = 'EXECUTE') AS public_execute,
    bool_or(acl.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'anon') AND acl.privilege_type = 'EXECUTE') AS anon_execute,
    bool_or(acl.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'authenticated') AND acl.privilege_type = 'EXECUTE') AS auth_execute,
    string_agg(
      DISTINCT (
        CASE acl.grantee
          WHEN 0 THEN 'PUBLIC'
          ELSE (SELECT rolname FROM pg_roles WHERE oid = acl.grantee)
        END || ':' || acl.privilege_type
      ),
      ', '
    ) AS grant_summary
  FROM aclexplode(COALESCE(p.proacl, acldefault('f', p.proowner))) AS acl
) priv ON p.oid IS NOT NULL;

-- ── 8) RLS bayrakları (pg_catalog) ──
INSERT INTO _migration_preflight (ord, check_id, status, detail)
SELECT 80 + row_number() OVER (ORDER BY c.relname),
  'rls.' || c.relname,
  CASE WHEN c.relrowsecurity THEN 'ok' ELSE 'warn_disabled' END,
  'rls_enabled=' || c.relrowsecurity::text || ' forced=' || c.relforcerowsecurity::text
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN (
    'custom_box_settings', 'custom_box_sizes', 'custom_box_products',
    'order_custom_boxes', 'order_custom_box_lines', 'online_payment_discount_settings'
  );

-- ── Sonuç ──
SELECT ord, check_id, status, detail
FROM _migration_preflight
ORDER BY ord;