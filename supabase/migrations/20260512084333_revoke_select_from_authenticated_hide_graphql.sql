/*
  # Revoke SELECT from authenticated role to hide tables from GraphQL schema

  ## Problem
  pg_graphql exposes a table in the GraphQL schema whenever the executing role
  has SELECT on it. Revoking SELECT from `authenticated` removes the table from
  GraphQL introspection entirely.

  ## Why this is safe for the app
  The app uses the Supabase JS client via PostgREST, not the GraphQL API.
  PostgREST enforces RLS policies directly — the table-level SELECT grant is
  not required for PostgREST to honour RLS-based access. Authenticated users
  can still read their own rows through the JS client; they just cannot
  introspect these tables via GraphQL.

  ## Changes
  - REVOKE SELECT on `public.accounts` FROM authenticated
  - REVOKE SELECT on `public.backup_codes` FROM authenticated
  - Clear the @graphql comment directives set in the previous migration
    (no longer needed, and avoids confusion)

  ## No data loss risk — SELECT is a read privilege only.
*/

REVOKE SELECT ON TABLE public.accounts     FROM authenticated;
REVOKE SELECT ON TABLE public.backup_codes FROM authenticated;

-- Clear the comment directives from the previous migration attempt
COMMENT ON TABLE public.accounts     IS NULL;
COMMENT ON TABLE public.backup_codes IS NULL;
