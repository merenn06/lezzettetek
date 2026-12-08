-- Salt okunur üretim denetimi (Dashboard SQL Editor)
-- Yalnızca SELECT ve katalog sorguları — INSERT/UPDATE/DELETE/DDL YOK.
-- Production'da migration ÇALIŞTIRMADAN önce/sonra karşılaştırma için.

-- ── A) Her zaman güvenle çalıştırılabilir (migration öncesi) ──

-- A1) orders.user_id sütunu var mı?
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'orders'
  AND column_name = 'user_id';

-- A2) RLS açık mı?
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('orders', 'order_items', 'order_custom_boxes', 'order_custom_box_lines')
ORDER BY c.relname;

-- A3) İlgili RLS politikaları (mevcut production politikalarını kaydedin)
SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('orders', 'order_items', 'order_custom_boxes', 'order_custom_box_lines')
ORDER BY tablename, policyname;

-- A4) authenticated / anon / service_role GRANT özeti
SELECT table_name, grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('orders', 'order_items', 'order_custom_boxes', 'order_custom_box_lines')
  AND grantee IN ('authenticated', 'anon', 'service_role')
ORDER BY table_name, grantee, privilege_type;

-- ── B) Yalnızca user_id sütunu migration sonrası varsa (A1 sonucu doluysa) ──

-- B1) user_id indeks
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'orders'
  AND indexname = 'idx_orders_user_id';

-- B2) user_id foreign key
SELECT
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_schema AS foreign_table_schema,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_schema = 'public'
  AND tc.table_name = 'orders'
  AND kcu.column_name = 'user_id';

-- B3) user_id dolu / boş sipariş sayıları (toplu eşleştirme yapılmadığını doğrulama)
-- NOT: user_id yoksa bu sorgu HATA verir — önce A1 ile sütunun varlığını doğrulayın.
SELECT
  COUNT(*) FILTER (WHERE user_id IS NOT NULL) AS orders_with_user_id,
  COUNT(*) FILTER (WHERE user_id IS NULL) AS orders_guest_or_unlinked,
  COUNT(*) AS orders_total
FROM public.orders;