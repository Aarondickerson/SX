# SX backend — LOCAL ONLY (synthetic data)

Engineer-approved design (`SX-next-iteration-v1.1/backend-review/`), implemented as
the server of record for the inquiry-intake slice. **Not applied to any remote
project.** No production migrations. No real data.

## Contents
- `migrations/0001_schema.sql` — tenancy spine + inquiry-intake domain (relational, ADR-R0-06).
- `migrations/0002_rls.sql` — RLS: tenant → location → role; scope from `auth.uid()`/memberships only (S3/S4).
- `migrations/0003_intake_rpc.sql` — `intake_inquiry` (atomic + idempotent) and `move_stage` (append-only, no outcome inference).
- `seed.sql` — 3 synthetic tenants, multiple users/roles/locations + cross-tenant rows.

## Verify (no Docker required)
The migrations + RLS + RPCs are exercised against an in-process Postgres (pglite):

    npm test            # includes tests/db/*.test.ts (RLS isolation + intake)

## Run against a real local stack (requires Docker — NOT run in CI here)
    npx supabase start            # local only
    npx supabase db reset         # applies migrations + seed locally
    # Do NOT `supabase link` / `db push` to the remote project without founder
    # authorization and a human-reviewed migration plan.
