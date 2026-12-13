# E1 Apply Evidence — `adopt-untitled-ui-design-system`

**Date:** 2026-12-13 · **Branch:** `apply/adopt-untitled-ui-design-system` (off main `2a2a02c`) · **Author:** builder agent.
**Status:** implemented, self-tested green. **Merged to `main` via PR #1 (merge commit `12fc6fb`) — founder GO 2026-12-13, independent review WAIVED by founder.** Follow-up items below are carried forward, not blockers.

## What changed (implementation)
- Adopted **React Aria Components 1.23.0** (Untitled UI's free OSS foundation) for interactive behavior; no paid tier, no Untitled UI palette imported.
- Reimplemented behind the **unchanged public API** — no page/consumer edits:
  - `Modal`, `Drawer` → React Aria `ModalOverlay`/`Modal`/`Dialog` (focus trap, Escape, outside-click dismiss, return-focus, scroll lock, `aria-modal`). Removed the hand-rolled `useLockScroll`/`useEscape`/`createPortal`.
  - `Segmented` → React Aria `RadioGroup`/`Radio` (roving focus, arrow-key nav).
  - `Toggle` → React Aria `Switch` (`role=switch`, Space/Enter).
  - `Button`/`IconButton` → added a shared visible `focusRing` (SX tokens).
- Fixed a real a11y gap: `Drawer` dialog had no accessible name → added `label` (default "Panel").
- **Token bridge:** all components styled with existing SX `--token` utilities only; `index.css`/`tailwind.config.ts` unchanged. Contract documented in `src/components/ui/README.md`.
- **Test harness:** Vitest + Testing Library (`vitest.config.ts`, `src/test/setup.ts`), Playwright (`playwright.config.ts`, `e2e/smoke.spec.ts`). Scripts: `test`, `test:watch`, `test:e2e`, `lint`.

## Deliberate scope decisions
- Leaf/presentational components (Badge, StatusDot, Avatar, Card, Skeleton, ConfidenceBar, Logo, state components) **kept custom** — already accessible/token-faithful, no OSS equivalent needed (per OSS-tier + custom-build decision).
- Input/Textarea/Field/Button **kept as native elements** + focus ring rather than React Aria `TextField`/`Button`, to protect the stable `onClick` prop surface (RAC Button uses `onPress`). Flagged as an open follow-up, not claimed complete (tasks 4.2 = partial).

## Test evidence (this environment)
| Check | Command | Result |
| --- | --- | --- |
| Typecheck | `npm run typecheck` | **PASS** (exit 0) |
| Production build | `npm run build` | **PASS** — JS 944.82 kB (gzip 270.66), CSS 25.09 kB |
| Unit/component | `npm test` | **PASS — 10/10** (2 files) |
| E2E smoke | `npm run test:e2e` | **NOT RUN** — Playwright browsers not provisioned (`npx playwright install`) |
| Visual parity (per theme) | manual | **NOT RUN** — deferred to reviewer |

Covered by unit tests: Modal labelled dialog + Escape-closes + Close-button, Drawer dialog + Escape, Button onClick + token-only classes, Toggle switch role/state + click + Space, Segmented radiogroup + selection.

## Open items for independent review (6.1) — no self-approval
- **Dependency security:** `npm audit` reports advisories in **dev tooling** (tinypool via vitest) and a **pre-existing** zod advisory; runtime bundle unaffected. Fixes require breaking upgrades — review before applying.
- **Bundle size:** +~88 KB from React Aria (856→945 KB); code-splitting is risk R4/gap G8.
- **A11y:** run the owned `accessible-by-default` scored gate; confirm return-focus + contrast per theme at the browser layer (Playwright).
- **`lint`** currently aliases `tsc --noEmit`; stand up a real ESLint config as follow-up.

## Not done (honest)
Visual-parity snapshot baseline (2.3), per-theme parity review (5.3), scored a11y gate (5.1), independent review (6.1), founder go/no-go + archive (6.3).
