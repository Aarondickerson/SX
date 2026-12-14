# SX — Vercel Hosting Architecture & Implementation Plan

**Decision:** Vercel (frontend) + Supabase (backend) + GitHub Actions (CI). Vercel **Pro** under **The Ward** org.
**Status:** CONFIG + PLAN prepared. **Nothing deployed.** Production deploy, real-data connection, and bypassing the backend-validation / qualified-engineer gates all require explicit founder approval.
**Framework preserved:** Vite 5 + React 18 SPA (`npm run build` → `dist/`). No framework migration.

---

## 1. Environment model (dev / preview / production)

| Environment | Vercel target | Git trigger | Supabase project | Data | Protection |
|---|---|---|---|---|---|
| **Development** | `vercel dev` / local | none (local only) | local stack (Docker) **or** a shared **synthetic** dev project | synthetic | n/a |
| **Preview** | Preview deployments | every push to a non-`main` branch + every PR | **synthetic** preview project (shared, non-prod) | synthetic only | Vercel Authentication ON (SSO/password) |
| **Production** | Production deployment | push/merge to `main` (promotion gated) | **production** project | real (only after go-live) | Deployment Protection + required checks |

Non-production (dev + preview) are wired **exclusively** to synthetic Supabase — enforced by per-environment env vars (below). Preview/production never share a Supabase project.

## 2. Required environment variables (Vercel → Project → Settings → Environment Variables)

Set per target. **Only `VITE_*` values ever reach the browser bundle.** The Supabase **secret key is never set on Vercel** for the frontend project (the SPA uses RLS + the publishable key only).

| Variable | Development | Preview | Production | Exposure |
|---|---|---|---|---|
| `VITE_DATA_BACKEND` | `supabase` (or `local`) | `supabase` | `supabase` | client (safe) |
| `VITE_SUPABASE_URL` | synthetic dev URL | **synthetic preview URL** | prod URL | client (public) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | synthetic dev anon | **synthetic preview anon** | prod anon | client (RLS-gated) |
| `SUPABASE_SECRET_KEY` | — | — | — | **NEVER on the frontend project.** Lives only in server runtimes (Edge Functions / CI secrets) that never render to the client. |

Notes:
- Mark `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` as **plain** (they're public); still scope them per-environment so preview can't point at prod.
- The secret key stays in Supabase's own server + GitHub Actions secrets (for migration jobs), **never** as a `VITE_*` var and never in `vercel env`.
- `.env*` remain gitignored; `.env.example` documents names only (already in repo).

## 3. Git integration & preview deployments
- Connect the GitHub repo `Aarondickerson/SX` to the Vercel project (Git-connected).
- **Production branch = `main`.** Every other branch + every PR gets an isolated **Preview URL** with a unique domain and the Preview env vars.
- `vercel.json` (committed) sets: `framework: vite`, `buildCommand: npm run build` (runs `tsc --noEmit` first), `outputDirectory: dist`, SPA rewrite (all non-asset routes → `/index.html`), long-cache immutable assets, and a security-header baseline (HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, CSP with `connect-src https://*.supabase.co wss://*.supabase.co`).
- `.vercelignore` keeps `supabase/`, `tests/`, `openspec/`, docs, and `.github/` out of the build upload.

## 4. Deployment readiness gates (integrate with Build / Review / Deliver + independent engineering review)
Order of gates before a change reaches production:
1. **Build** — `npm run build` (typecheck + Vite) must pass; Vercel preview must build green.
2. **CI (GitHub Actions `backend-validation.yml`)** — unit + pglite DB suite + real-Postgres RLS/RPC assertions. Make these **required status checks** on `main` (branch protection).
3. **Review** — Bugbot/security-review subagents on the PR; blocking findings resolved.
4. **Independent engineering review** — qualified human sign-off on RLS/tenant/transaction + any migration plan (unchanged gate).
5. **Deliver** — only after 1–4: promote the preview to production via **manual promotion** (not auto-promote), with founder approval.

Vercel settings that enforce this:
- **Git → "Only deploy when checks pass"** (or an **Ignored Build Step** that exits non-zero until required checks are green).
- **Deployment Protection** on Production (Vercel Authentication + only promote from a reviewed commit).
- Preview deployments protected by **Vercel Authentication** so synthetic/preview data isn't publicly browsable.

## 5. Multi-tenant, white-label-first + custom domains
- The app is already white-label-first: branding is per-`workspace` (tokens → `brand.tsx`), no hardcoded brand in config. Hosting does not change this.
- **Single Vercel project, many domains.** Tenant/customer-owned domains are added as **additional production domains** (or via the Vercel Domains API) pointing at the same production deployment; the app resolves tenant → branding at runtime from the host/workspace.
- Reserve a wildcard (e.g. `*.app.sx...`) for per-tenant subdomains; add apex/custom customer domains individually when a customer goes live.
- No per-tenant Vercel project is needed — keeps infra simple and branding dynamic.

## 6. Spending controls, protection & rollback
- **Spend Management** (Pro): set a monthly budget with alerts and, optionally, **auto-pause** at a hard cap to prevent runaway usage spikes.
- **Deployment Protection:** Vercel Authentication on Preview; Production promotion restricted + protected.
- **Rollback:** Vercel keeps immutable deployments — **"Instant Rollback"** re-points production to a previous good deployment in seconds (no rebuild). Document: Production → Deployments → pick last-good → Promote/Rollback. Pair with the manual-promotion policy so a bad promote is instantly reversible.
- **Secret hygiene:** rotate the earlier-exposed Supabase secret (already flagged S1); never store it on Vercel frontend.

## 7. Cloudflare evaluation (DNS + optional security) — recommendation: **DNS only, optional**
| Option | Benefit | Added complexity | Verdict |
|---|---|---|---|
| Cloudflare DNS (registrar/DNS only, "DNS-only"/grey-cloud for Vercel records) | Central DNS mgmt, fast propagation, easy per-tenant records | Low | **OK / optional** |
| Cloudflare proxy (orange-cloud) in front of Vercel | WAF, bot mgmt, DDoS | **Double-CDN**: conflicts with Vercel's edge, cert/SSL and cache edge cases, harder custom-domain onboarding for tenants | **Avoid by default** |
Vercel already provides TLS, global edge, and DDoS mitigation. Recommendation: use Cloudflare **only as DNS** if you want one DNS pane; keep tenant domains **DNS-only (grey cloud)** pointing at Vercel. Revisit Cloudflare WAF only if a concrete security requirement emerges — don't add the proxy layer pre-emptively.

## 8. Estimated operating cost (monthly, order-of-magnitude)
| Item | Plan | Est. cost |
|---|---|---|
| Vercel **Pro** | per seat | **$20 / member / mo** (e.g. 1–3 seats = $20–$60) |
| Vercel usage (bandwidth/builds) | included allotments on Pro; overages metered | ~$0 at dev/preview scale; set Spend Management cap |
| Supabase (synthetic dev/preview) | Free tier can cover non-prod, or Pro | $0 (Free) or **$25 / project / mo** (Pro) |
| Supabase (production) | Pro | **$25 / mo** + usage, when live |
| Cloudflare (DNS only) | Free | **$0** |
| GitHub Actions | existing | within current plan |
| **Pre-production total** | | **~$20–$45 / mo** (Vercel Pro 1 seat + free Supabase) |
| **With production live** | | **~$45–$110 / mo** typical early-stage |
Figures are planning estimates; confirm against current Vercel/Supabase pricing at setup.

## 9. Implementation plan (ordered; gated steps flagged)
1. ✅ `vercel.json` + `.vercelignore` committed (this change). CLI already installed (48.4.1); MCP endpoint added to Cursor config.
2. **[USER]** `vercel login`, then select/confirm **The Ward** team (Pro).
3. Link the project: `vercel link` (scope The Ward) — or create via dashboard connected to `Aarondickerson/SX`, production branch `main`.
4. Create the **synthetic preview** Supabase project (non-prod, synthetic seed); apply `supabase/migrations/*` + `seed.sql` to it via a reviewed migration run (gated — qualified-engineer sign-off).
5. Set env vars per target (§2) — preview → synthetic project only.
6. Turn on: Preview **Vercel Authentication**, **Spend Management** cap, "deploy only when checks pass", required status checks on `main` (GitHub branch protection).
7. Trigger a **preview** deploy from a feature branch; validate the app loads against synthetic Supabase.
8. Add custom/tenant domains as needed (§5).
9. **Production go-live** — only after gates §4 and explicit founder approval. Not now.

## 10. What requires YOU (cannot be done headless)
- `vercel login` + confirming the **The Ward** Pro team (browser OAuth).
- Click **"Needs login"** on the Vercel MCP server in Cursor to authorize MCP.
- Creating the synthetic preview Supabase project + authorizing the (reviewed) migration run.
- Approving production go-live, custom domains, and any real-data connection.

## 11. Guardrails honored
- No production deploy, no real customer data, no remote migration, no gate bypass performed.
- Privileged Supabase secret never placed in frontend/Vercel env.
- Frontend framework + white-label-first architecture preserved.
