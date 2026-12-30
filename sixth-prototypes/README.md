# sixth-prototypes (PX-01)

Local experience prototypes for **Sixth Business** and **Sixth Personal**. They are for founder review only. They are not the product, and they are not deployed.

- **Synthetic data only.** Every person, practice, number and email here is invented: `555` numbers and `example.test` addresses.
- **Nothing real happens.** There is no backend, Supabase, credentials, network calls, payments or messages. The practice system (PMS), the schedule imports, Sixth's intelligence and every price are simulated, and each one is labelled in the UI.
- **Isolated from the root app.** The folder has its own `package.json` and lockfile, and the root build, typecheck, tests, CI and Vercel do not read it. The root `tsconfig` includes only `src`, root Vitest reads `src/**` and `tests/**`, root Playwright reads `./e2e`, root Tailwind scans `./src/**`, and no Vercel config is added here.

## Run it

You need Node 20 or newer.

```bash
cd sixth-prototypes
npm install

npm run dev:business   # http://localhost:5181
npm run dev:personal   # http://localhost:5182
npm run dev            # both
```

The ports are fixed (`--strictPort`). If a port is busy, the server stops instead of moving to another port.

## Check it

```bash
npm run typecheck      # whole workspace, strict TS
npm test               # Vitest unit and integration tests (jsdom)
npm run build          # production builds of both apps
npm run test:e2e       # Playwright; starts both dev servers or reuses running ones
```

Playwright uses its bundled Chromium (`npx playwright install chromium`). To drive an installed Google Chrome instead, run `PX_PW_CHANNEL=chrome npm run test:e2e`.

## Layout

```
apps/
  business/              Sixth Business (white-label workspace; WFD dental slice)  :5181
  personal/              Sixth Personal (consumer product; working name)          :5182
packages/
  design-system/         tokens (light + dark), Geist, Tailwind preset, primitives,
                         overlays, states, shell pieces, planning views, search box, brand
  shared-capabilities/   typed capability contracts, permission checks, search, notifications
  prototype-data/        namespaced localStorage store, collections, idempotency, seed reset, fault injection
  intelligence-adapter/  deterministic Sixth adapter, proposal → confirm → commit, failure UI
tests/e2e/               business.*.spec.ts and personal.*.spec.ts
```

Packages are consumed as TypeScript source (`"main": "./src/index.ts"`) and have no build step.

## Foundation rules

- **Tokens.** The Figma library is the visual authority, and these values match it and the repo's `src/index.css`. Light: bg `#F6F6F2`, ink `#101013`, accent `#1D4ED8`. Dark: bg `#121214`, ink `#F2F2EE`, accent `#6FA8FF` (solid `#2563EB`). Use the Tailwind names (`bg-surface`, `text-muted`, `bg-accent-solid` and so on), never raw hex. The `--sixth-dot` colour on the mark and wordmark is fixed and never takes a tenant or brand-kit accent. Use `checkAccent()` before applying any custom accent.
- **Navigation.** An active item shows a fill, its icon, a 3 px indicator and `aria-current`. Role gating *hides* items instead of dimming them. Targets are at least 44 px. Breakpoints are desktop ≥1024, tablet 768–1023 and mobile <768 (`useBreakpoint`).
- **Sixth.** Sixth output is always attributed ("Sixth" + dot). It sits in a right panel on desktop, a bottom sheet below that, and a floating button when closed. It is never a nav item. Sixth proposes, and nothing changes until the user applies; consequential actions need an explicit confirm. Success shows only after the store write returns.
- **Data.** Each app owns one store under `sixth.px.<app>.v<version>.*` (`state`, `meta`, `idempotency`). Reset clears only that prefix, so resetting Business never touches Personal and the reverse. Corrupt stored data falls back to the seed and records `meta.recoveredAt`. Pass an `idempotencyKey` to `collection.create` for anything a retry could double.
- **Capabilities.** One contract serves both the direct control and Sixth. `checkPermission(contract, actor, surface)` returns a reason (`deferred`, `surface`, `context` or `permission`) that the UI shows. Risk levels are read, draft, reversible and consequential (L0–L3).
- **Failure paths.** The adapter produces `ambiguous`, `invalid`, `unauthorized`, `processing_failure` and `source_unavailable`, plus a simulated outage. Every failure offers a manual route. Both apps' Settings or Prototype data pages have switches for the outage and for each simulated source.
- **Honesty labels.** Use `SimulatedTag` for faked systems, `DeferredNote` for planned-but-not-built features, and `IllustrativePrice` for every price ("Illustrative — not a final price"). Never ship a button that does nothing.

## Two builders in parallel

| Area | Business builder (PX-01C) | Personal builder (PX-01D) |
|---|---|---|
| `apps/business/**` | owns | — |
| `apps/personal/**` | — | owns |
| `tests/e2e/business.*` / `personal.*` | owns | owns |
| `packages/*` | additive changes only | additive changes only |

Shared packages change **additively**. New exports and new optional props are fine. A rename, a removal or a change to a default or a token value needs agreement from both builders, since the other app depends on it. Put product-specific code in the app, not the package. Each app has its own capability registry, scenarios, seed and store namespace, so the two never share records.

## Where things stand

The foundation is complete. Business has its shell (rail with tooltips, written secondary nav, smart search, role switcher, notifications, the Sixth panel and a mobile bottom nav), plus Today, Prototype data and labelled placeholders for every other module. Personal has its own shell (written sidebar with Hubs, floating Sixth, a mobile bottom nav), plus a combined Today/Home, Hubs with List and Agenda views, Settings with reset, and labelled placeholders for Library, People & sharing, and Plan & usage. Everything else is marked for PX-01C or PX-01D in the UI.
