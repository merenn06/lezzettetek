-- Migration 20261208 sonrası salt okunur doğrulama (Dashboard SQL Editor)

-- 1) user_id sütunu ve indeks
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'user_id';

SELECT indexname FROM pg_indexes
WHERE schemaname = 'public' AND tablename = 'orders' AND indexname = 'idx_orders_user_id';

-- 2) RLS durumu
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('orders', 'order_items', 'order_custom_boxes', 'order_custom_box_lines')
ORDER BY c.relname;

-- 3) Politikalar (yalnızca müşteri SELECT beklenir)
SELECT tablename, policyname, roles, cmd, qual
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('orders', 'order_items', 'order_custom_boxes', 'order_custom_box_lines')
ORDER BY tablename, policyname;

-- 4) authenticated sütun grant'leri (tablo düzeyi SELECT olmamalı)
SELECT table_name, privilege_type, string_agg(column_name, ', ' ORDER BY column_name) AS columns
FROM information_schema.column_privileges
WHERE table_schema = 'public'
  AND grantee = 'authenticated'
  AND table_name IN ('orders', 'order_items', 'order_custom_boxes', 'order_custom_box_lines')
GROUP BY table_name, privilege_type
ORDER BY table_name, privilege_type;

SELECT table_name, grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('orders', 'order_items', 'order_custom_boxes', 'order_custom_box_lines')
  AND grantee IN ('authenticated', 'anon', 'PUBLIC', 'service_role', 'postgres')
ORDER BY table_name, grantee, privilege_type;

-- 4b) PUBLIC / anon — tablo düzeyi grant beklenmez
SELECT table_name, grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('orders', 'order_items', 'order_custom_boxes', 'order_custom_box_lines')
  AND grantee IN ('anon', 'PUBLIC')
ORDER BY table_name, grantee, privilege_type;

-- 4c) Efektif yetkiler (pg_catalog) — authenticated yalnızca sütun SELECT
SELECT
  r.rolname AS grantee,
  c.relname AS table_name,
  has_table_privilege(r.rolname, c.oid, 'SELECT') AS effective_table_select,
  has_table_privilege(r.rolname, c.oid, 'INSERT') AS effective_table_insert,
  has_table_privilege(r.rolname, c.oid, 'UPDATE') AS effective_table_update,
  has_table_privilege(r.rolname, c.oid, 'DELETE') AS effective_table_delete
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
CROSS JOIN pg_roles r
WHERE n.nspname = 'public'
  AND c.relname IN ('orders', 'order_items', 'order_custom_boxes', 'order_custom_box_lines')
  AND r.rolname IN ('authenticated', 'anon', 'service_role')
ORDER BY c.relname, r.rolname;

-- 4d) Hassas orders sütunları — authenticated SELECT olmamalı
SELECT
  has_column_privilege('authenticated', 'public.orders', 'email', 'SELECT') AS auth_can_select_email,
  has_column_privilege('authenticated', 'public.orders', 'payment_token', 'SELECT') AS auth_can_select_payment_token,
  has_column_privilege('authenticated', 'public.orders', 'customer_name', 'SELECT') AS auth_can_select_customer_name,
  has_column_privilege('authenticated', 'public.orders', 'id', 'SELECT') AS auth_can_select_id;

-- 4e) service_role — tam tablo yetkisi korunmalı
SELECT
  c.relname AS table_name,
  has_table_privilege('service_role', c.oid, 'SELECT') AS sr_select,
  has_table_privilege('service_role', c.oid, 'INSERT') AS sr_insert,
  has_table_privilege('service_role', c.oid, 'UPDATE') AS sr_update,
  has_table_privilege('service_role', c.oid, 'DELETE') AS sr_delete
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('orders', 'order_items', 'order_custom_boxes', 'order_custom_box_lines')
ORDER BY c.relname;

-- 5) user_id dağılımı (backfill yapılmadığını doğrula — çoğu NULL)
SELECT
  COUNT(*) FILTER (WHERE user_id IS NOT NULL) AS orders_with_user_id,
  COUNT(*) FILTER (WHERE user_id IS NULL) AS orders_without_user_id,
  COUNT(*) AS orders_total
FROM public.orders;

-- 6) Efektif politika özeti (pg_policies + RLS açık tablolar)
SELECT
  n.nspname AS schema,
  c.relname AS table_name,
  c.relrowsecurity AS rls_on,
  (SELECT count(*) FROM pg_policies p WHERE p.schemaname = n.nspname AND p.tablename = c.relname) AS policy_count
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('orders', 'order_items', 'order_custom_boxes', 'order_custom_box_lines')
ORDER BY c.relname;