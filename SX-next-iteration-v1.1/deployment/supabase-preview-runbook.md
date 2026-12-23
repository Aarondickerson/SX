# SX — Synthetic Preview Supabase: setup runbook

**Goal:** a dedicated **synthetic, non-production** Supabase project that Vercel **Preview** (and local dev) point at, so previews exercise the real backend without touching production or real data.
**Gates (unchanged):** remote migrations require the qualified-engineer RLS/tenant/transaction sign-off + your explicit go. Secret key never leaves the server. No production, no real data.

---

## Step 1 — You create the project (synthetic/non-prod)
In the Supabase dashboard (org of your choice), create a new project, e.g. **`sx-preview-synthetic`**.
- Region: closest to your users.
- This project holds **synthetic data only** — never import real patients.
- From **Project Settings → API**, copy:
  - Project URL → `https://<preview-ref>.supabase.co`
  - **Publishable / anon** key (`sb_publishable_…`) — client-safe.
  - Secret key (`sb_secret_…`) — **keep in the dashboard only**; do NOT send it to Vercel or me.

Give me the **URL + publishable key** (those two are safe to share). Do not paste the secret key.

## Step 2 — Apply the schema (reviewed migration run — GATED)
Once the qualified-engineer sign-off is confirmed, link and push the committed migrations (`supabase/migrations/0001..0004` + `seed.sql`) to the synthetic preview project from a trusted machine:

```sh
# one-time link to the SYNTHETIC preview project (never production)
supabase link --project-ref <preview-ref>
# apply the reviewed, committed migrations + synthetic seed
supabase db push
# (optional) load synthetic seed if not applied by push
psql "$SUPABASE_DB_URL" -f supabase/seed.sql
```

This is the first and only remote migration, to a **synthetic** project. I will prepare/validate the command but not run it against a remote without your go.

## Step 3 — I set Vercel env vars (Preview + Development only)
With the URL + publishable key you provide, I set these on the `sx` project via MCP, scoped to **preview** and **development** targets (NOT production):

| Variable | Value | Targets |
|---|---|---|
| `VITE_DATA_BACKEND` | `supabase` | preview, development |
| `VITE_SUPABASE_URL` | `https://<preview-ref>.supabase.co` | preview, development |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` | preview, development |

- **Production stays on the local-demo flag** (no backend) until a separate production go-live decision.
- `SUPABASE_SECRET_KEY` is **not** set on Vercel at all (the SPA uses RLS + publishable key only).

## Step 4 — Verify a preview
- Push a feature branch / open a PR → Vercel builds a Preview behind SSO.
- Sign in through Vercel Authentication, confirm the app loads and reads/writes go through the synthetic backend (RLS-scoped), and that an unauthenticated/cross-tenant request is denied.

## Step 5 — Supabase Auth allowed origins
In the synthetic project → **Authentication → URL Configuration**, add the Vercel preview domain pattern (e.g. `https://sx-*-the-ward.vercel.app`) and `http://localhost:5173` to the allowed redirect/site URLs so sign-in works on previews.

---

## Guardrails recap
- Synthetic data only; no production; no real customer data.
- Secret key stays server-side (dashboard / CI secret), never `VITE_*`, never on Vercel, never in chat.
- Migration run is gated on qualified-engineer sign-off + your explicit go.
- Production remains the SSO-protected demo until a separate go-live approval.
