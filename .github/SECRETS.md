# CI / deployment secrets & variables

How to configure GitHub Actions + Vercel for SX / The Ward **by name only** — no
value ever lives in the repo. Full rationale: `docs/sx-env-secret-strategy.md`;
rotation: `docs/sx-secret-rotation-runbook.md`.

## Principles

- **Separate Supabase project per environment.** `staging` and `production` never
  share a URL, anon key, service-role key, or DB password.
- **Public vs secret split.** `VITE_*` values are inlined into the client bundle
  and are public (anon key is RLS-gated). The service-role key / DB URL **bypass
  RLS** and must only exist in secret scope — never a `VITE_*` var, never a
  client build step.
- **Environment-scoped** secrets gate production behind the `production`
  Environment's protection rules / required reviewers.

## GitHub repository Secrets (shared)

| Name | Purpose |
| --- | --- |
| `VERCEL_TOKEN` | deploy auth to Vercel |
| `VERCEL_ORG_ID` | Vercel org id |
| `VERCEL_PROJECT_ID` | Vercel project id |

## GitHub Environment config — create `staging` and `production`

Variables (public — safe in the client build):

| Name | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | that environment's Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | that environment's anon/publishable key (RLS-gated) |

Secrets (never reach the client build; used only by server/migration jobs):

| Name | Purpose |
| --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | elevated server jobs / Edge Functions only |
| `SUPABASE_DB_URL` | migrations / `audit-rls` only (contains DB password) |

Staging-only (for the live two-tenant E2E, synthetic users):

| Name | Kind | Purpose |
| --- | --- | --- |
| `E2E_BASE_URL` | Variable | base URL under test |
| `E2E_TENANT_A_EMAIL` / `E2E_TENANT_A_PASSWORD` | Secret | tenant A synthetic user |
| `E2E_TENANT_B_EMAIL` / `E2E_TENANT_B_PASSWORD` | Secret | tenant B synthetic user |

## Workflows

- `env-hygiene.yml` — runs on every push/PR; no secrets, no network. Blocks
  secret-prefixed `VITE_*` names, committed keys/DB passwords, and tracked env
  files other than `.env.example`.
- `backend-validation.yml` — synthetic-only DB/RLS validation; never links a
  remote Supabase project.
- `deploy.yml` — **inert template**, `workflow_dispatch` only. Enable after the
  secrets/Environments above exist. Builds the client with public vars only,
  then deploys to Vercel.

## Hard rules

- Never commit, print, echo, or log a secret value (CI logs mask Secrets; keep
  it that way — no `echo "$SECRET"`).
- Rotate anon + service keys and the DB password every 90 days and on any
  suspected exposure; always **revoke** the old credential after cutover.
- CI never connects to a live Supabase project; live checks run only in the
  `staging` Environment against synthetic data.
