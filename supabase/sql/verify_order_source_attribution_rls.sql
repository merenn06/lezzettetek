-- Migration sonrası manuel doğrulama (production'da salt okunur).

-- 1) RLS açık mı?
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'order_source_attribution';

-- 2) Policy tanımları
SELECT policyname, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'order_source_attribution';

-- 3) Tablo seviyesi GRANT (information_schema)
SELECT grantee, privilege_type
FROM information_schema.table_privileges
WHERE table_schema = 'public'
  AND table_name = 'order_source_attribution'
ORDER BY grantee, privilege_type;

-- 4) Efektif yetkiler (anon / authenticated → false beklenir)
SELECT
  has_table_privilege('anon', 'public.order_source_attribution', 'SELECT') AS anon_select,
  has_table_privilege('anon', 'public.order_source_attribution', 'INSERT') AS anon_insert,
  has_table_privilege('anon', 'public.order_source_attribution', 'UPDATE') AS anon_update,
  has_table_privilege('anon', 'public.order_source_attribution', 'DELETE') AS anon_delete,
  has_table_privilege('authenticated', 'public.order_source_attribution', 'SELECT') AS auth_select,
  has_table_privilege('authenticated', 'public.order_source_attribution', 'INSERT') AS auth_insert,
  has_table_privilege('authenticated', 'public.order_source_attribution', 'UPDATE') AS auth_update,
  has_table_privilege('authenticated', 'public.order_source_attribution', 'DELETE') AS auth_delete,
  has_table_privilege('service_role', 'public.order_source_attribution', 'SELECT') AS service_select,
  has_table_privilege('service_role', 'public.order_source_attribution', 'INSERT') AS service_insert,
  has_table_privilege('service_role', 'public.order_source_attribution', 'UPDATE') AS service_update,
  has_table_privilege('service_role', 'public.order_source_attribution', 'DELETE') AS service_delete;

-- Beklenti: anon_* ve auth_* → false; service_* → true
-- RLS deny policy + REVOKE nedeniyle anon/authenticated efektif erişemez.