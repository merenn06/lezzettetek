-- =============================================================================
-- profiles.role — MIGRATION SONRASI salt okunur doğrulama
-- =============================================================================

SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname = 'profiles';

SELECT policyname, roles, cmd
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'profiles'
ORDER BY policyname;

SELECT count(*) AS public_wide_policy_count
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'profiles'
  AND policyname = 'Public can view full_name for reviews';

SELECT count(*) AS reviewer_names_view_count
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname = 'profile_reviewer_names'
  AND c.relkind = 'v';

SELECT tgname FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
WHERE c.relname = 'profiles' AND tgname = 'profiles_protect_role_column';

-- Effective privileges (pg_catalog)
SELECT 'anon' AS grantee, priv,
       has_table_privilege('anon', 'public.profiles', priv) AS effective
FROM unnest(ARRAY['INSERT','SELECT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) AS priv;

SELECT 'authenticated' AS grantee, priv,
       has_table_privilege('authenticated', 'public.profiles', priv) AS effective
FROM unnest(ARRAY['INSERT','SELECT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) AS priv;

SELECT column_name, priv,
       has_column_privilege('authenticated', 'public.profiles', column_name, priv) AS effective
FROM (
  VALUES
    ('id', 'INSERT'),
    ('full_name', 'INSERT'),
    ('full_name', 'UPDATE'),
    ('email', 'UPDATE'),
    ('phone', 'UPDATE'),
    ('role', 'INSERT'),
    ('role', 'UPDATE'),
    ('created_at', 'INSERT'),
    ('created_at', 'UPDATE')
) AS t(column_name, priv);

SELECT p.id, lower(coalesce(p.email, u.email)) AS email, p.role
FROM public.profiles p
LEFT JOIN auth.users u ON u.id = p.id
WHERE lower(coalesce(p.email, u.email)) IN (
  'mustafaerenalkan@gmail.com',
  'info@teklezzet.com'
);