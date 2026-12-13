# Tasks

> Planning only. Do not start until the ADR-R0-07 prerequisites clear (license tier verified, version pinned, token map approved) and apply is authorized. Keep the build green at every step; remove a hand-authored component only when its replacement passes.

> Applied 2026-12-13 on branch `apply/adopt-untitled-ui-design-system` (off main `2a2a02c`). Evidence: `SX-next-iteration-v1.1/reconciliation/E1-design-system-apply-evidence.md`.

## 1. Prerequisites (gate — before any dependency is added)
- [x] 1.1 License decided (founder 2026-12-13): **free OSS tier only; no purchase**. Components not covered by OSS are custom-built.
- [x] 1.2 OSS coverage confirmed: adopt React Aria Components (Untitled UI's OSS foundation) for behavior; presentational pieces (Badge, StatusDot, Avatar, Card, Skeleton, ConfidenceBar, Logo, state components) stay custom-built on SX tokens. See `src/components/ui/README.md`.
- [x] 1.3 Pinned exact: `react-aria-components` 1.23.0, `vitest` 2.1.9, `@testing-library/react` 16.3.3, `@testing-library/jest-dom` 6.9.1, `@testing-library/user-event` 14.6.15, `jsdom` 25.0.1, `@playwright/test` 1.66.0.
- [x] 1.4 Token bridge documented (`README.md`); components styled with SX tokens only. Contrast inherits the already-tuned per-theme tokens in `index.css`; independent contrast re-validation folded into 5.1/6.1.

## 2. Test harness (shared with inquiry-intake-transaction)
- [x] 2.1 Added Vitest + Testing Library; `test`, `test:watch`, `test:e2e`, `lint` scripts. (`lint` currently aliases `tsc --noEmit`; dedicated ESLint config is a follow-up.)
- [x] 2.2 Added Playwright config + `e2e/smoke.spec.ts` (app-boot guard). **NOT RUN** in this environment — needs `npx playwright install` (browsers not provisioned).
- [ ] 2.3 Snapshot/visual-parity baseline — DEFERRED (no automated pre-migration snapshot captured; parity checked manually via build + behavior tests).

## 3. Token bridge
- [x] 3.1 Components author SX `--token` utilities directly (bridge, not replacement); no Untitled UI palette imported. `index.css`/`tailwind.config.ts` unchanged — existing tokens reused.
- [x] 3.2 No hardcoded brand color (asserted by a unit test; governed by `sx-white-label-builder`). Both theme classes continue to drive all colors.

## 4. Migrate primitives (component-by-component, build stayed green)
- [x] 4.1 Leaf (Badge, StatusDot, Avatar, Skeleton, Card): kept custom, token-faithful — no OSS equivalent needed.
- [~] 4.2 Inputs: added shared visible `focusRing` to Button/IconButton; Input/Textarea/Field retained as native accessible elements. **React Aria `Button`/`TextField` migration DEFERRED** — RAC Button's `onPress` model would change the stable `onClick` prop surface; revisit only if a concrete a11y gap is found.
- [x] 4.3 Composite: Segmented → React Aria `RadioGroup`/`Radio`; Toggle → React Aria `Switch`; ConfidenceBar kept (presentational).
- [x] 4.4 Overlays: Drawer, Modal → React Aria `ModalOverlay`/`Modal`/`Dialog` (focus trap, Escape, outside-click, return-focus, scroll lock, aria-modal). Drawer dialog given an accessible name (fixed a RAC a11y warning).
- [x] 4.5 State components render on the new primitives — full typecheck + build green.

## 5. Accessibility & parity verification
- [~] 5.1 React Aria provides the baseline; fixed the one RAC a11y warning (unnamed Drawer dialog). Formal `accessible-by-default` scored-gate audit folded into independent review (6.1).
- [x] 5.2 Keyboard operability + visible focus + dialog focus management — covered by Vitest (switch Space, radiogroup arrow/selection, Escape-closes) and the shared focus ring.
- [ ] 5.3 Per-theme visual parity review — DEFERRED to reviewer (manual, both themes).

## 6. Review & handoff (no self-approval)
- [~] 6.1 Independent review **WAIVED by founder (2026-12-13, "skip review and go")**. Open items (dev-tooling npm-audit advisories, bundle +88KB, scored a11y gate, per-theme contrast/visual parity) carried forward as follow-ups.
- [x] 6.2 Typecheck PASS, build PASS, Vitest 10/10 PASS; captured. NOT RUN: Playwright E2E, visual parity.
- [x] 6.3 Founder GO (2026-12-13). Merged to `main` via PR #1 (merge commit `12fc6fb`). Ready to archive.
