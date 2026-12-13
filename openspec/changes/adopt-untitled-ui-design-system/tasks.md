# Tasks

> Planning only. Do not start until the ADR-R0-07 prerequisites clear (license tier verified, version pinned, token map approved) and apply is authorized. Keep the build green at every step; remove a hand-authored component only when its replacement passes.

## 1. Prerequisites (gate — before any dependency is added)
- [x] 1.1 License decided (founder 2026-12-13): **free OSS tier only; no purchase**. Components not covered by OSS are custom-built.
- [ ] 1.2 Confirm each of the 13 primitives + overlays is covered by the OSS tier; list the ones to custom-build (candidates: ConfidenceBar, Logo, SyncChip, StaleBanner, DemoTag)
- [ ] 1.3 Pin exact versions: untitled-ui (OSS), react-aria-components, vitest, @playwright/test (all free)
- [ ] 1.4 Produce the Untitled UI → SX semantic token map for both themes; validate contrast

## 2. Test harness (shared with inquiry-intake-transaction)
- [ ] 2.1 Add Vitest + testing-library; add `test` and `lint` scripts
- [ ] 2.2 Add Playwright; smoke E2E of login → home → patients to guard the migration
- [ ] 2.3 Snapshot/visual-parity baseline of current components before migrating

## 3. Token bridge
- [ ] 3.1 Map Untitled UI tokens onto SX `--token` CSS variables in `index.css`/`tailwind.config.ts`
- [ ] 3.2 Verify both themes re-skin with no hardcoded brand color (sx-white-label-builder self-check)

## 4. Migrate primitives (component-by-component, build stays green)
- [ ] 4.1 Leaf: Badge, StatusDot, Avatar, Skeleton, Card
- [ ] 4.2 Inputs: Button, IconButton, Field, Input, Textarea (React Aria)
- [ ] 4.3 Composite: Segmented (RadioGroup/ToggleButtonGroup), Toggle, ConfidenceBar
- [ ] 4.4 Overlays: Drawer, Modal (React Aria focus trap/Escape/return-focus)
- [ ] 4.5 Verify state components (LoadingRows, EmptyState, ErrorState, PermissionDenied, StaleBanner, SyncChip, DemoTag) render on new primitives

## 5. Accessibility & parity verification
- [ ] 5.1 Run the accessible-by-default scored gate on migrated components; fix any line scoring 0
- [ ] 5.2 Confirm keyboard operability + visible focus + dialog focus management
- [ ] 5.3 Visual parity review against the pre-migration baseline per theme

## 6. Review & handoff (no self-approval)
- [ ] 6.1 Independent production-readiness + security review of new deps and token bridge
- [ ] 6.2 Typecheck + build + tests green; capture evidence (NOT RUN for anything skipped)
- [ ] 6.3 Founder go/no-go; archive this OpenSpec change after approval and verified conformance
