-- =============================================================================
-- profiles.role güvenliği — GERİ ALMA (production preflight öncesi duruma yakın)
-- 20260414_protect_profiles_role.sql uygulandıysa çalıştırın.
-- Mevcut admin satırlarına ve veriye dokunmaz.
-- =============================================================================

BEGIN;

DROP VIEW IF EXISTS public.profile_reviewer_names;

DROP TRIGGER IF EXISTS profiles_protect_role_column ON public.profiles;
DROP FUNCTION IF EXISTS public.profiles_protect_role_column();
DROP FUNCTION IF EXISTS public.profiles_role_write_is_privileged();

-- Sütun bazlı kısıtları kaldır
REVOKE INSERT (id, full_name, email, phone) ON TABLE public.profiles FROM authenticated;
REVOKE UPDATE (full_name, email, phone) ON TABLE public.profiles FROM authenticated;

-- Production preflight (2026-04): anon + authenticated tablo düzeyi tam yazma/okuma
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.profiles TO anon;
GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.profiles TO authenticated;

-- Eski public SELECT politikası (yorumlar için — migration öncesi production)
DROP POLICY IF EXISTS "Public can view full_name for reviews" ON public.profiles;
CREATE POLICY "Public can view full_name for reviews"
  ON public.profiles
  FOR SELECT
  TO public
  USING (true);

DO $$
DECLARE
  v_count int;
BEGIN
  SELECT count(*)::int INTO v_count FROM public.profiles WHERE role = 'admin';
  IF v_count < 2 THEN
    RAISE EXCEPTION 'profiles_rollback_check_failed: admin sayısı %', v_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    WHERE c.relname = 'profiles' AND t.tgname = 'profiles_protect_role_column'
  ) THEN
    -- trigger kaldırıldı — beklenen
    NULL;
  ELSE
    RAISE EXCEPTION 'profiles_rollback_check_failed: trigger hâlâ var';
  END IF;
END $$;

COMMIT;