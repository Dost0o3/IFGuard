/*
  # Restore SELECT grant for authenticated role

  ## Context
  The previous migration revoked SELECT from `authenticated` on `accounts` and
  `backup_codes` in an attempt to hide them from the GraphQL schema. This breaks
  the Supabase Data API (PostgREST), which requires the table-level SELECT grant
  to serve read queries.

  pg_graphql has no comment directive to exclude a table from the GraphQL schema
  — visibility is controlled solely by role grants. The Supabase security advisor
  flags any table with SELECT granted to `authenticated` as "visible in GraphQL
  schema", but this is expected behaviour when RLS is in use.

  Both tables have RLS enabled with ownership-scoped policies, so:
  - Unauthenticated users: no access (anon grant fully revoked in prior migration)
  - Authenticated users: can only read/write their own rows (enforced by RLS)
  - GraphQL schema: tables appear, but RLS still blocks cross-user data access

  ## Changes
  - GRANT SELECT on `public.accounts` TO authenticated
  - GRANT SELECT on `public.backup_codes` TO authenticated
*/

GRANT SELECT ON TABLE public.accounts     TO authenticated;
GRANT SELECT ON TABLE public.backup_codes TO authenticated;
