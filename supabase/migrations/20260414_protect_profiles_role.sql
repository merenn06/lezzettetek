-- =============================================================================
-- profiles.role + profil gizliliği (production preflight uyumu)
--
-- - Role yükseltmeyi engeller (trigger + sütun GRANT); ayrıcalık: PostgreSQL rolü
-- - Public USING(true) SELECT politikası kaldırılır (view yok; isimler app/service_role)
-- - anon/authenticated: gereksiz tablo yetkileri kaldırılır
-- - Bitişte kapsamlı effective privilege doğrulaması
-- =============================================================================

BEGIN;

-- ── Ön koşullar ──
DO $$
DECLARE
  v_rls boolean;
  v_admin_count int;
BEGIN
  SELECT c.relrowsecurity
  INTO v_rls
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'profiles';

  IF v_rls IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'profiles_preflight_failed: profiles RLS kapalı';
  END IF;

  SELECT count(*)::int INTO v_admin_count
  FROM public.profiles
  WHERE role = 'admin';

  IF v_admin_count < 2 THEN
    RAISE EXCEPTION 'profiles_preflight_failed: en az 2 admin satırı gerekli (mevcut: %)', v_admin_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.profiles p
    LEFT JOIN auth.users u ON u.id = p.id
    WHERE lower(coalesce(p.email, u.email)) = 'mustafaerenalkan@gmail.com'
      AND p.role = 'admin'
  ) OR NOT EXISTS (
    SELECT 1
    FROM public.profiles p
    LEFT JOIN auth.users u ON u.id = p.id
    WHERE lower(coalesce(p.email, u.email)) = 'info@teklezzet.com'
      AND p.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'profiles_preflight_failed: doğrulanmış iki admin hesabı bulunamadı';
  END IF;
END $$;

-- Önceki denemelerde oluşmuş public view kaldır
DROP VIEW IF EXISTS public.profile_reviewer_names;

-- ── Ayrıcalık: doğrulanmış PostgreSQL oturum rolü (esas) ──
CREATE OR REPLACE FUNCTION public.profiles_role_write_is_privileged()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT current_user IN ('service_role', 'postgres', 'supabase_admin');
$$;

CREATE OR REPLACE FUNCTION public.profiles_protect_role_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF public.profiles_role_write_is_privileged() THEN
    IF NEW.role IS NULL OR btrim(NEW.role) = '' THEN
      NEW.role := 'user';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.role := 'user';
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.role := OLD.role;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_protect_role_column ON public.profiles;

CREATE TRIGGER profiles_protect_role_column
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.profiles_protect_role_column();

COMMENT ON FUNCTION public.profiles_protect_role_column() IS
  'authenticated: role=user (insert) veya sabit (update). service_role/postgres serbest.';

DROP POLICY IF EXISTS "Public can view full_name for reviews" ON public.profiles;

-- ── Tablo yetkileri ──
REVOKE ALL ON TABLE public.profiles FROM PUBLIC;
REVOKE ALL ON TABLE public.profiles FROM anon;

REVOKE ALL ON TABLE public.profiles FROM authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT INSERT (id, full_name, email, phone) ON TABLE public.profiles TO authenticated;
GRANT UPDATE (full_name, email, phone) ON TABLE public.profiles TO authenticated;

-- service_role dokunulmaz

-- ── Bitiş doğrulaması ──
DO $$
DECLARE
  v bool;
  v_count int;
  v_priv text;
  v_granted boolean;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    WHERE c.relname = 'profiles'
      AND t.tgname = 'profiles_protect_role_column'
      AND NOT t.tgisinternal
  ) THEN
    RAISE EXCEPTION 'profiles_postcheck_failed: trigger yok';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'Public can view full_name for reviews'
  ) THEN
    RAISE EXCEPTION 'profiles_postcheck_failed: public profiles politikası hâlâ var';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'profile_reviewer_names'
      AND c.relkind = 'v'
  ) THEN
    RAISE EXCEPTION 'profiles_postcheck_failed: profile_reviewer_names view hâlâ var';
  END IF;

  -- anon: profiles üzerinde hiçbir tablo yetkisi olmamalı
  FOREACH v_priv IN ARRAY ARRAY[
    'INSERT', 'SELECT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'
  ] LOOP
    SELECT has_table_privilege('anon', 'public.profiles', v_priv) INTO v_granted;
    IF v_granted THEN
      RAISE EXCEPTION 'profiles_postcheck_failed: anon profiles % yetkisi var', v_priv;
    END IF;
  END LOOP;

  -- authenticated: tehlikeli yetkiler kapalı
  FOREACH v_priv IN ARRAY ARRAY['DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] LOOP
    SELECT has_table_privilege('authenticated', 'public.profiles', v_priv) INTO v_granted;
    IF v_granted THEN
      RAISE EXCEPTION 'profiles_postcheck_failed: authenticated profiles % yetkisi var', v_priv;
    END IF;
  END LOOP;

  SELECT has_table_privilege('authenticated', 'public.profiles', 'SELECT') INTO v;
  IF NOT v THEN
    RAISE EXCEPTION 'profiles_postcheck_failed: authenticated SELECT yok';
  END IF;

  SELECT has_column_privilege('authenticated', 'public.profiles', 'id', 'INSERT') INTO v;
  IF NOT v THEN
    RAISE EXCEPTION 'profiles_postcheck_failed: authenticated id INSERT yok';
  END IF;

  SELECT has_column_privilege('authenticated', 'public.profiles', 'full_name', 'INSERT') INTO v;
  IF NOT v THEN
    RAISE EXCEPTION 'profiles_postcheck_failed: authenticated full_name INSERT yok';
  END IF;

  SELECT has_column_privilege('authenticated', 'public.profiles', 'full_name', 'UPDATE') INTO v;
  IF NOT v THEN
    RAISE EXCEPTION 'profiles_postcheck_failed: authenticated full_name UPDATE yok';
  END IF;

  SELECT has_column_privilege('authenticated', 'public.profiles', 'email', 'UPDATE') INTO v;
  IF NOT v THEN
    RAISE EXCEPTION 'profiles_postcheck_failed: authenticated email UPDATE yok';
  END IF;

  SELECT has_column_privilege('authenticated', 'public.profiles', 'phone', 'UPDATE') INTO v;
  IF NOT v THEN
    RAISE EXCEPTION 'profiles_postcheck_failed: authenticated phone UPDATE yok';
  END IF;

  FOREACH v_priv IN ARRAY ARRAY['role', 'created_at'] LOOP
    SELECT has_column_privilege('authenticated', 'public.profiles', v_priv, 'INSERT') INTO v;
    IF v THEN
      RAISE EXCEPTION 'profiles_postcheck_failed: authenticated % INSERT var', v_priv;
    END IF;
    SELECT has_column_privilege('authenticated', 'public.profiles', v_priv, 'UPDATE') INTO v;
    IF v THEN
      RAISE EXCEPTION 'profiles_postcheck_failed: authenticated % UPDATE var', v_priv;
    END IF;
  END LOOP;

  SELECT count(*)::int INTO v_count FROM public.profiles WHERE role = 'admin';
  IF v_count < 2 THEN
    RAISE EXCEPTION 'profiles_postcheck_failed: admin sayısı % (< 2)', v_count;
  END IF;
END $$;

COMMIT;