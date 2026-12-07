-- =============================================================================
-- Repo ile production fonksiyonunu hizalamak için (İSTEĞE BAĞLI, commit sonrası)
-- profiles_role_write_is_privileged: yalnızca current_user (session_user kaldırıldı)
-- Davranış değişmez; PostgREST service_role zaten current_user = service_role.
-- Production'a tekrar tam migration ÇALIŞTIRMAYIN — yalnızca bu CREATE OR REPLACE.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.profiles_role_write_is_privileged()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT current_user IN ('service_role', 'postgres', 'supabase_admin');
$$;