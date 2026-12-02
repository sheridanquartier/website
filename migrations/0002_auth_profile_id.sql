-- 0002_auth_profile_id.sql
--
-- Neon Managed Better Auth user ids are opaque strings. The installed
-- `@neon/auth`/Better Auth typings only guarantee `string`; Better Auth's
-- default Postgres id generator uses a 32-character alphanumeric value, not a
-- UUID. A UUID column would therefore reject valid Neon users.
--
-- Safety properties:
--   * additive and idempotent: a TEXT column is left untouched
--   * no data is written or deleted
--   * an existing UUID column is converted only while user_profiles is empty
--   * if profiles already exist, the migration fails with a clear error instead
--     of destructively transforming production data

DO $$
DECLARE
  current_type TEXT;
  profile_count BIGINT;
BEGIN
  IF to_regclass('public.user_profiles') IS NULL THEN
    RAISE EXCEPTION
      'public.user_profiles fehlt; Migration 0001 muss zuerst angewendet werden.';
  END IF;

  SELECT c.data_type
    INTO current_type
    FROM information_schema.columns c
   WHERE c.table_schema = 'public'
     AND c.table_name = 'user_profiles'
     AND c.column_name = 'id';

  IF current_type IS NULL THEN
    RAISE EXCEPTION 'public.user_profiles.id fehlt.';
  END IF;

  IF current_type = 'text' THEN
    RETURN;
  END IF;

  IF current_type <> 'uuid' THEN
    RAISE EXCEPTION
      'Unerwarteter Typ für public.user_profiles.id: %. Erwartet: uuid oder text.',
      current_type;
  END IF;

  SELECT COUNT(*)
    INTO profile_count
    FROM public.user_profiles;

  IF profile_count > 0 THEN
    RAISE EXCEPTION
      'public.user_profiles enthält % Zeilen. Die automatische UUID-zu-TEXT-Konvertierung wurde abgebrochen; bestehende Profile müssen manuell migriert werden.',
      profile_count;
  END IF;

  ALTER TABLE public.user_profiles
    ALTER COLUMN id TYPE TEXT USING id::text;
END
$$;
