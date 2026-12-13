---
name: sx-white-label-builder
description: >-
  White-label platform authority for SX Core. Load whenever work touches
  per-tenant branding, terminology, logos, domains, or feature flags — or
  whenever a brand color, product name, or customer-specific string is about to
  be hardcoded. Enforces: one codebase, many brands via design tokens; no
  hardcoded customer brand; strict tenant brand isolation (no crossover).
allowed-tools: [Read, Grep, Glob]
license: Proprietary — The Ward HQ / SX. Internal use only.
compatibility: >-
  WFD Connect repo. Brand layer: src/lib/brand.tsx (BRANDS, BrandProvider),
  tailwind.config.ts + src/index.css (CSS-variable tokens, .theme-* classes),
  index.html (anti-flash + <html class>), src/lib/config.ts
  (WORKSPACE, AVAILABLE_MODULES feature flags), src/components/ui/Logo.tsx.
metadata:
  skill-id: WARD-SKILL-WL-001
  author: The Ward HQ
  version: "0.1.0"
  provenance: first-party
  priority: P0
  scope: technology
  owner-role: Builder (with Solutions Architect for tenant-config contracts)
  status: REVIEW
  runtime-authorization: not-granted
  references:
    - "SX-master-product-requirements-v1.md (WFD-01 foundation)"
    - "WFD-Connect-design-alignment-v1.md"
    - "openspec/config.yaml (white-label tokens rule)"
---

# sx-white-label-builder

## Purpose
Keep SX Core genuinely white-label: a single React/TS/Vite codebase that renders
as any customer's brand through tokens and config, with zero customer-specific
values baked into components. This skill owns *how brand/terminology/flags are
expressed* so a second tenant ships without a fork.

## When to use
- Adding/modifying a brand, theme, logo, wordmark, tagline, or product name.
- Any time a color, font, product string, or customer name would be written
  literally into a component.
- Adding a feature flag, per-tenant terminology, or module availability toggle.
- Reviewing a PR for white-label compliance.

## When NOT to use
- Backend tenant data isolation / RLS / auth → `sx-tenant-security`.
- Rules about *customer* (non-SX) brand correctness and attribution →
  `ward-brand-governance` (load alongside this skill for customer-facing UI).
- Dental domain meaning → `wfd-dental-workflows`.

## Non-negotiable rules
1. **No hardcoded customer brand.** Colors come only from CSS-variable tokens
   (`rgb(var(--token) / <alpha-value>)` per `tailwind.config.ts`), never hex
   literals in components. Product name, wordmark, tagline, monogram and AI label
   come from the `Brand` object in `brand.tsx` via `useBrand()`, never literals.
2. **One codebase, token-skinned.** A brand switch is a class on `<html>`
   (`.theme-wfd` / `.theme-sx`) plus the `Brand` record — no forked components,
   no per-brand conditionals scattered through the tree. Add a brand by adding a
   `BRANDS` entry + a `.theme-*` token block, nothing else.
3. **No brand crossover.** Two tenants rendered side by side must share zero
   brand state. Brand/theme selection is explicit and persisted per the
   documented key (`wfd-connect:brand:v1`); never leak one tenant's tokens,
   logo, or copy into another. Default/fallback must be deliberate.
4. **Feature availability is config, not code deletion.** Module/feature
   gating flows through `config.ts` (`AVAILABLE_MODULES`) and role modules —
   not by commenting out or hard-removing UI. Unavailable != hidden-by-hack.
5. **Terminology is data.** Customer-specific wording (e.g. "patient" vs
   "client", location names) is configuration, not inline strings.
6. **No flash of wrong brand.** The anti-flash path in `index.html` must set the
   correct `<html>` theme class before paint; don't regress it.
7. **Accessibility survives every skin.** Each theme's tokens must pass contrast;
   never ship a brand that fails keyboard/contrast (coordinate with the
   accessibility skill / `ward-experience-review`).

## Inputs required
- Which brand(s)/tenant(s) the change targets and the intended default.
- The tokens/strings/flags involved and where they currently live.

## Procedure
1. **Scan for literals.** Grep the diff for hex colors (`#[0-9a-fA-F]{3,8}`),
   the product names (`WFD|SX Core|Woodlands`), and brand copy in components.
   Each hit must move to a token (`index.css`/`tailwind.config.ts`) or the
   `Brand`/`config` object.
2. **Express brand via tokens/config.** Add or edit the `.theme-*` token block
   and/or the `BRANDS` entry; consume through `useBrand()` and token classes.
3. **Add feature/terminology changes to config**, not into component branches.
4. **Isolation check.** Confirm no shared mutable brand state; verify switching
   brand fully re-skins and leaves no stale token/logo/string.
5. **Anti-flash check.** Verify `index.html` still applies the theme class pre-paint.
6. **Contrast check.** Verify the affected tokens meet contrast in every theme.

## Outputs / deliverables
- A diff where brand/terminology/flags are tokenized/config-driven, plus a note
  listing any literals removed and the token/config they moved to.

## Acceptance self-check
- [ ] Two synthetic tenants render with distinct brand and **no crossover**.
- [ ] No hardcoded customer hex, product name, or brand copy remains in components.
- [ ] A new brand could be added by only editing `BRANDS` + a `.theme-*` block + config.
- [ ] Feature/module gating is config-driven; nothing hard-deleted to "disable".
- [ ] No flash of the wrong brand on load.
- [ ] Each theme passes contrast / keyboard checks.

If any box fails: **stop and fix before handoff.**

## Permission ceiling
| Read | Write | Shell | Network | Secrets/env | Production | Deploy |
|---|---|---|---|---|---|---|
| A | A | R | D | D | D | D |

Writes limited to task-branch paths. Shell only for an allowlisted build/preview
to verify theming. No network, secrets, production, or deploy from this skill.

## Provenance & governance
First-party; status **REVIEW**; runtime authorization **not granted** (needs G3
sandbox + G6 QA with a two-tenant isolation negative test, then G7 release).

## References
- PRD: WFD-01 foundation ("Two tenants isolated; branding and location access").
- Code: `src/lib/brand.tsx`, `tailwind.config.ts`, `src/index.css`, `index.html`,
  `src/lib/config.ts`, `src/components/ui/Logo.tsx`.
