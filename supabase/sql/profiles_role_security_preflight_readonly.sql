-- =============================================================================
-- profiles.role güvenliği — MIGRATION ÖNCESİ salt okunur kontrol
-- Supabase SQL Editor: production’da çalıştırın (SELECT only).
-- =============================================================================

-- RLS durumu
SELECT
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname = 'profiles';

-- Aktif RLS politikaları
SELECT
  policyname,
  permissive,
  roles,
  cmd,
  qual AS using_expression,
  with_check AS with_check_expression
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'profiles'
ORDER BY policyname;

-- Trigger'lar
SELECT tgname, pg_get_triggerdef(t.oid) AS trigger_def
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname = 'profiles'
  AND NOT t.tgisinternal
ORDER BY tgname;

-- Tablo / sütun yetkileri (authenticated, anon, service_role)
SELECT grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public' AND table_name = 'profiles'
  AND grantee IN ('authenticated', 'anon', 'service_role', 'postgres')
ORDER BY grantee, privilege_type;

SELECT grantee, column_name, privilege_type
FROM information_schema.column_privileges
WHERE table_schema = 'public' AND table_name = 'profiles'
  AND grantee IN ('authenticated', 'anon', 'service_role')
ORDER BY grantee, column_name, privilege_type;

-- Sütunlar
SELECT column_name, column_default, is_nullable, data_type
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'profiles'
ORDER BY ordinal_position;

-- Beklenen risk: "Public can view full_name for reviews" USING(true) tüm sütunları açar
SELECT policyname, qual
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'profiles'
  AND policyname = 'Public can view full_name for reviews';

-- Korunacak admin hesapları (deploy öncesi kayıt)
SELECT p.id, lower(coalesce(p.email, u.email)) AS email, p.role, p.full_name
FROM public.profiles p
LEFT JOIN auth.users u ON u.id = p.id
WHERE p.role IN ('admin', 'staff')
ORDER BY p.role, email;

-- mustafaerenalkan@gmail.com + info@teklezzet.com doğrulama
SELECT p.id, lower(coalesce(p.email, u.email)) AS email, p.role
FROM public.profiles p
LEFT JOIN auth.users u ON u.id = p.id
WHERE lower(coalesce(p.email, u.email)) IN (
  'mustafaerenalkan@gmail.com',
  'info@teklezzet.com'
);