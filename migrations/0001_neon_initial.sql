-- 0001_neon_initial.sql
--
-- Neon PostgreSQL foundation replacing the Supabase schema.
--
-- Security model:
--   * PostgreSQL is server-only. It is never exposed directly to the browser.
--   * Authorization (resident / community_admin / superadmin) lives in
--     application code and is backed by public.user_profiles.
--   * PUBLIC gets no schema, table or sequence privileges. The connection owner
--     is the application server role.
--
-- This migration is additive and idempotent where practical. It never drops a
-- table or deletes data.

-- Required for the room_bookings exclusion constraint (equality parts).
CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;

-- ============================================
-- ENUMS
-- ============================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM pg_type t
      JOIN pg_namespace n ON n.oid = t.typnamespace
     WHERE t.typname = 'community_type'
       AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.community_type AS ENUM ('sheridan-junia', 'wagnisshare', 'wogenau');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM pg_type t
      JOIN pg_namespace n ON n.oid = t.typnamespace
     WHERE t.typname = 'post_type'
       AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.post_type AS ENUM ('angebot', 'gesuch', 'tausch');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM pg_type t
      JOIN pg_namespace n ON n.oid = t.typnamespace
     WHERE t.typname = 'trade_type'
       AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.trade_type AS ENUM ('tausch', 'skill-angebot', 'skill-gesuch');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM pg_type t
      JOIN pg_namespace n ON n.oid = t.typnamespace
     WHERE t.typname = 'user_role'
       AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.user_role AS ENUM ('resident', 'community_admin', 'superadmin');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM pg_type t
      JOIN pg_namespace n ON n.oid = t.typnamespace
     WHERE t.typname = 'booking_status'
       AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.booking_status AS ENUM ('pending', 'confirmed', 'cancelled');
  END IF;
END
$$;

-- ============================================
-- AUTHORIZATION PROFILES
-- ============================================

-- id is the Neon Auth user id. A community value alone must never grant admin
-- rights; the role must be explicit. community_admin requires a community.
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY,
  role public.user_role NOT NULL DEFAULT 'resident',
  community public.community_type,
  display_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT user_profiles_community_admin_requires_community
    CHECK (role <> 'community_admin' OR community IS NOT NULL)
);

-- ============================================
-- POSTS (Schwarzes Brett)
-- ============================================

-- created_by is a server-side principal reference. It intentionally has no
-- foreign key because ownership for residents is creator_session_id and the
-- auth provider may evolve independently.
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type public.post_type NOT NULL,
  category TEXT NOT NULL,
  offer TEXT,
  seek TEXT,
  image_url TEXT,
  community public.community_type NOT NULL,
  contact_name TEXT NOT NULL,
  contact_info TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_by UUID,
  creator_session_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- TRADES (Tauschboerse + Skills)
-- ============================================

CREATE TABLE IF NOT EXISTS public.trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type public.trade_type NOT NULL,
  offer TEXT,
  seek TEXT,
  image_url TEXT,
  community public.community_type NOT NULL,
  contact_name TEXT NOT NULL,
  contact_info TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_by UUID,
  creator_session_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- EVENTS
-- ============================================

CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  community public.community_type NOT NULL,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- BLOG POSTS
-- ============================================

CREATE TABLE IF NOT EXISTS public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  content TEXT NOT NULL,
  excerpt TEXT,
  image_url TEXT,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  community public.community_type NOT NULL,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- LEND ITEMS (Verleihpool)
-- ============================================

CREATE TABLE IF NOT EXISTS public.lend_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL
    CHECK (category IN ('werkzeug', 'garten', 'haushalt', 'freizeit', 'sonstiges')),
  image_url TEXT,
  community public.community_type NOT NULL,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  contact TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- ROOM BOOKINGS
-- ============================================

-- Minimal conflict-protection table for the existing email-based room workflow.
-- The workflow itself is untouched; UI integration comes later. Cancelled
-- bookings are excluded from the overlap constraint and therefore do not block.
--
-- community_key is a stored text representation maintained by a BEFORE trigger.
-- An enum-to-text cast is not immutable, so it cannot appear in an exclusion /
-- index expression. Keeping the cast in a trigger lets btree_gist compare a
-- plain text column and works independently of enum GiST opclass availability.
CREATE TABLE IF NOT EXISTS public.room_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community public.community_type NOT NULL,
  community_key TEXT,
  resource TEXT NOT NULL,
  resource_key TEXT GENERATED ALWAYS AS (lower(btrim(resource))) STORED,
  title TEXT,
  contact_name TEXT,
  contact_info TEXT,
  status public.booking_status NOT NULL DEFAULT 'pending',
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT room_bookings_time_range_valid CHECK (ends_at > starts_at)
);

-- Make the derived key column safe for partially created / pre-existing tables.
-- Backfilling it does not rewrite booking data; it only fills a derived cache.
ALTER TABLE public.room_bookings ADD COLUMN IF NOT EXISTS community_key TEXT;
UPDATE public.room_bookings
   SET community_key = community::text
 WHERE community_key IS NULL;
ALTER TABLE public.room_bookings ALTER COLUMN community_key SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM pg_constraint
     WHERE conname = 'room_bookings_no_overlap'
       AND conrelid = 'public.room_bookings'::regclass
  ) THEN
    ALTER TABLE public.room_bookings
      ADD CONSTRAINT room_bookings_no_overlap
      EXCLUDE USING gist (
        community_key WITH =,
        resource_key WITH =,
        tstzrange(starts_at, ends_at, '[)') WITH &&
      )
      WHERE (status <> 'cancelled');
  END IF;
END
$$;

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS posts_expires_at_idx ON public.posts (expires_at);
CREATE INDEX IF NOT EXISTS posts_community_idx ON public.posts (community);
CREATE INDEX IF NOT EXISTS posts_type_idx ON public.posts (type);
CREATE INDEX IF NOT EXISTS posts_created_by_idx ON public.posts (created_by);
CREATE INDEX IF NOT EXISTS posts_creator_session_id_idx ON public.posts (creator_session_id);

CREATE INDEX IF NOT EXISTS trades_expires_at_idx ON public.trades (expires_at);
CREATE INDEX IF NOT EXISTS trades_community_idx ON public.trades (community);
CREATE INDEX IF NOT EXISTS trades_type_idx ON public.trades (type);
CREATE INDEX IF NOT EXISTS trades_created_by_idx ON public.trades (created_by);
CREATE INDEX IF NOT EXISTS trades_creator_session_id_idx ON public.trades (creator_session_id);

CREATE INDEX IF NOT EXISTS events_starts_at_idx ON public.events (starts_at);
CREATE INDEX IF NOT EXISTS events_community_idx ON public.events (community);
CREATE INDEX IF NOT EXISTS events_created_by_idx ON public.events (created_by);

CREATE INDEX IF NOT EXISTS blog_posts_slug_idx ON public.blog_posts (slug);
CREATE INDEX IF NOT EXISTS blog_posts_published_idx ON public.blog_posts (published);
CREATE INDEX IF NOT EXISTS blog_posts_community_idx ON public.blog_posts (community);
CREATE INDEX IF NOT EXISTS blog_posts_created_by_idx ON public.blog_posts (created_by);
CREATE INDEX IF NOT EXISTS blog_posts_published_at_idx ON public.blog_posts (published_at);

CREATE INDEX IF NOT EXISTS lend_items_category_idx ON public.lend_items (category);
CREATE INDEX IF NOT EXISTS lend_items_community_idx ON public.lend_items (community);
CREATE INDEX IF NOT EXISTS lend_items_created_by_idx ON public.lend_items (created_by);
CREATE INDEX IF NOT EXISTS lend_items_available_idx ON public.lend_items (available);

CREATE INDEX IF NOT EXISTS user_profiles_role_idx ON public.user_profiles (role);
CREATE INDEX IF NOT EXISTS user_profiles_community_idx ON public.user_profiles (community);

CREATE INDEX IF NOT EXISTS room_bookings_community_idx ON public.room_bookings (community);
CREATE INDEX IF NOT EXISTS room_bookings_resource_key_idx ON public.room_bookings (resource_key);
CREATE INDEX IF NOT EXISTS room_bookings_starts_at_idx ON public.room_bookings (starts_at);
CREATE INDEX IF NOT EXISTS room_bookings_status_idx ON public.room_bookings (status);
CREATE INDEX IF NOT EXISTS room_bookings_created_by_idx ON public.room_bookings (created_by);

-- ============================================
-- TRIGGER FUNCTIONS
-- ============================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Keep the stored text key in sync without putting a non-immutable cast into an
-- index or exclusion expression.
CREATE OR REPLACE FUNCTION public.set_room_booking_community_key()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.community_key = NEW.community::text;
  RETURN NEW;
END;
$$;

-- Preserve the existing blog rule: publishing sets published_at. Additionally,
-- inserting an already-published row sets it when no explicit timestamp was
-- supplied. Unpublishing deliberately keeps the historical timestamp.
CREATE OR REPLACE FUNCTION public.set_published_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.published IS TRUE THEN
    IF TG_OP = 'INSERT' THEN
      NEW.published_at = COALESCE(NEW.published_at, NOW());
    ELSIF NOT COALESCE(OLD.published, FALSE) THEN
      NEW.published_at = NOW();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- ============================================
-- TRIGGERS
-- ============================================

DROP TRIGGER IF EXISTS update_posts_updated_at ON public.posts;
CREATE TRIGGER update_posts_updated_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_trades_updated_at ON public.trades;
CREATE TRIGGER update_trades_updated_at
  BEFORE UPDATE ON public.trades
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_events_updated_at ON public.events;
CREATE TRIGGER update_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_blog_posts_updated_at ON public.blog_posts;
CREATE TRIGGER update_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_blog_post_published_at ON public.blog_posts;
CREATE TRIGGER set_blog_post_published_at
  BEFORE INSERT OR UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_published_at();

DROP TRIGGER IF EXISTS update_lend_items_updated_at ON public.lend_items;
CREATE TRIGGER update_lend_items_updated_at
  BEFORE UPDATE ON public.lend_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_room_booking_community_key ON public.room_bookings;
CREATE TRIGGER set_room_booking_community_key
  BEFORE INSERT OR UPDATE ON public.room_bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_room_booking_community_key();

DROP TRIGGER IF EXISTS update_room_bookings_updated_at ON public.room_bookings;
CREATE TRIGGER update_room_bookings_updated_at
  BEFORE UPDATE ON public.room_bookings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- PRIVILEGES
-- ============================================

-- The database is server-only. Remove implicit PUBLIC access, including future
-- objects created in the public schema. Grant the direct privileges first so the
-- connection owner keeps access even when it is not the schema owner.
GRANT USAGE, CREATE ON SCHEMA public TO CURRENT_USER;
REVOKE ALL ON SCHEMA public FROM PUBLIC;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;

ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC;
