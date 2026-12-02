-- 0003_security_corrections.sql
--
-- Security corrections:
--   1. Auth-principal columns store opaque Neon Auth user ids (TEXT), not UUIDs.
--   2. Durable, server-side rate-limit buckets for serverless deployments.
--
-- Safety properties:
--   * additive and idempotent: TEXT columns / existing buckets are left untouched
--   * no row data is deleted
--   * content record ids and resident-owned creator_session_id stay unchanged
--   * indexes on converted columns are rebuilt automatically by PostgreSQL
--
-- Migration 0001 must exist and migration 0002 must have converted
-- public.user_profiles.id to TEXT before this file runs.

-- ============================================
-- AUTH-PRINCIPAL COLUMNS (UUID -> TEXT)
-- ============================================

-- Neon Auth / Better Auth user ids are opaque strings. Every column that
-- semantically references such a principal becomes TEXT so it can hold any
-- provider-issued id. Content ids (UUID primary keys) and creator_session_id
-- (a resident-owned opaque token) are deliberately not part of this list.
DO $$
DECLARE
  target RECORD;
  current_type TEXT;
  profile_id_type TEXT;
BEGIN
  IF to_regclass('public.user_profiles') IS NULL THEN
    RAISE EXCEPTION
      'public.user_profiles fehlt; Migration 0001 muss zuerst angewendet werden.';
  END IF;

  SELECT c.data_type
    INTO profile_id_type
    FROM information_schema.columns c
   WHERE c.table_schema = 'public'
     AND c.table_name = 'user_profiles'
     AND c.column_name = 'id';

  IF profile_id_type IS DISTINCT FROM 'text' THEN
    RAISE EXCEPTION
      'public.user_profiles.id muss TEXT sein; Migration 0002 muss zuerst angewendet werden.';
  END IF;

  FOR target IN
    SELECT *
      FROM (VALUES
        ('posts', 'created_by'),
        ('trades', 'created_by'),
        ('events', 'created_by'),
        ('blog_posts', 'created_by'),
        ('lend_items', 'created_by'),
        ('room_bookings', 'created_by')
      ) AS auth_principal_columns(table_name, column_name)
  LOOP
    IF to_regclass(format('public.%I', target.table_name)) IS NULL THEN
      CONTINUE;
    END IF;

    SELECT c.data_type
      INTO current_type
      FROM information_schema.columns c
     WHERE c.table_schema = 'public'
       AND c.table_name = target.table_name
       AND c.column_name = target.column_name;

    -- Missing column: leave the table as-is. TEXT: already migrated.
    IF current_type IS NULL OR current_type = 'text' THEN
      CONTINUE;
    END IF;

    IF current_type <> 'uuid' THEN
      RAISE EXCEPTION
        'Unerwarteter Typ für public.%.%: % (erwartet: uuid oder text).',
        target.table_name, target.column_name, current_type;
    END IF;

    -- USING keeps every existing value (including NULLs) while widening the
    -- type. A NOT NULL constraint is preserved by ALTER COLUMN ... TYPE.
    EXECUTE format(
      'ALTER TABLE public.%I ALTER COLUMN %I TYPE TEXT USING %I::text',
      target.table_name, target.column_name, target.column_name
    );
  END LOOP;
END
$$;

-- ============================================
-- DURABLE RATE LIMITING
-- ============================================

-- Buckets are keyed by a SHA-256 hash of the rate-limit identity. Raw IP
-- addresses and usernames are never stored. reset_at is the end of the fixed
-- window; the consumer atomically resets the count when it has elapsed.
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  key_hash TEXT PRIMARY KEY,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  reset_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Supports bounded cleanup of expired buckets without scanning the table:
--   DELETE FROM public.rate_limit_buckets WHERE reset_at < NOW() - INTERVAL '1 day';
CREATE INDEX IF NOT EXISTS rate_limit_buckets_reset_at_idx
  ON public.rate_limit_buckets (reset_at);

REVOKE ALL ON public.rate_limit_buckets FROM PUBLIC;
