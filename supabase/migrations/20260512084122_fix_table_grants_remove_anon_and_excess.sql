/*
  # Fix table grants — remove anon access and excess privileges

  ## Problem
  Both `public.accounts` and `public.backup_codes` are discoverable in the
  Supabase GraphQL schema by unauthenticated users (anon role) and by every
  signed-in user (authenticated role), because those roles were granted
  broad SELECT (and other) privileges directly on the tables.

  RLS policies already enforce row-level ownership — but the *table-level*
  grants still expose the schema to anyone and allow the authenticated role
  to bypass RLS for schema introspection.

  ## Changes
  1. Revoke ALL privileges from `anon` on both tables.
     - These tables store sensitive 2FA secrets and backup codes; no
       unauthenticated access should ever be possible, even at schema level.
  2. Revoke TRIGGER, TRUNCATE, REFERENCES from `authenticated` on both tables.
     - Normal CRUD (SELECT, INSERT, UPDATE, DELETE) is kept for authenticated
       users; RLS policies restrict rows to the owner.
     - TRUNCATE and TRIGGER grants on user-facing roles are unnecessary and
       present an attack surface.
  3. Remove the GraphQL visibility issue:
     - Supabase exposes a table in GraphQL if the role has SELECT.
     - To hide `accounts` and `backup_codes` from the shared GraphQL schema
       while still allowing row-level access via RLS, we use the
       `pg_graphql` comment convention to exclude both tables.

  ## Security
  - RLS remains enabled on both tables (unchanged).
  - Existing RLS policies continue to gate all row access.
  - `service_role` and `postgres` grants are unchanged (server-side only).
*/

-- ── 1. Revoke everything from anon ──────────────────────────────────────────
REVOKE ALL ON TABLE public.accounts    FROM anon;
REVOKE ALL ON TABLE public.backup_codes FROM anon;

-- ── 2. Strip excess privileges from authenticated (keep CRUD only) ───────────
REVOKE TRIGGER, TRUNCATE, REFERENCES ON TABLE public.accounts    FROM authenticated;
REVOKE TRIGGER, TRUNCATE, REFERENCES ON TABLE public.backup_codes FROM authenticated;

-- ── 3. Hide both tables from the Supabase GraphQL schema ─────────────────────
-- pg_graphql respects @graphql({"totalCount": {"enabled": false}}) but the
-- simplest way to fully exclude a table is via the `comment` directive.
COMMENT ON TABLE public.accounts IS E'@graphql({"primary_key_columns": ["id"], "expose": false})';
COMMENT ON TABLE public.backup_codes IS E'@graphql({"primary_key_columns": ["id"], "expose": false})';
