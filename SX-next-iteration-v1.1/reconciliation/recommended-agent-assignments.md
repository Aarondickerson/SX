# SX — Recommended Agent Assignments (next slice)

**Iteration:** SX-14-ITER-002 · **Date:** 2026-12-13 · For OpenSpec change `inquiry-intake-transaction`.
Routing per `SX-owned-skill-routing-v1.1.md`. **"Owned/used" is not installation, license clearance, validation or runtime authorization** — each skill is evaluated before activation, loaded scoped, and never treated as authority above project policy. Builder and independent-reviewer contexts are separated; no agent self-approves a protected merge/deploy.

| Role (gate) | Owned skill (primary) | In-house overlay | Task on this slice |
|---|---|---|---|
| Orchestration (G5 dispatch) | master-orchestrator | ward-orchestrator (to build) | Issue bounded task contract; one primary loop; log decisions. |
| Continuity | continuity-record | — | Record baseline SHA `b478779…`, spec/ADR versions, runs. |
| Budget | token-governor | — | Track execution budget; stop on exhaustion. |
| Skill registry | skill-pack-manager | ward-skill-evaluator (to build) | Pin scoped skill versions; enforce S008 not executed pre-review. |
| Product | senior-product-manager | — | Confirm P0 scope + data-ownership contracts; no scope expansion. |
| Phase/delivery | project-phase-manager + project-management-engine | — | Track gates G0–G7; sequence tasks. |
| Architecture | engineering-workflow-skills-14 | sx-product-architect (to build) | Data-access seam, tenant model, idempotency contract (ADR-R0-01..03). Needs qualified human (R3). |
| Tenant security | supabase-rls-security-auditor | sx-tenant-security (to build) | RLS design + cross-tenant/location negative tests (ADR-R0-02). Adapt from Next.js (R2). |
| Integration reliability | webhook-replay-idempotency-contract-gate (S008) | sx-integration-engineer (to build) | Idempotency/retry patterns for intake write. **Static-review the bundled script before running it** (WARD-POL-001). |
| Dental domain | — | **wfd-dental-workflows** (drafted) | Enforce inquiry≠patient, no auto-merge, pending≠confirmed on merge/pipeline (ADR-R0-04). |
| Builder | dev-agents | — | Implement bounded change only after stack-compatibility check (Vite/React, not Nuxt). |
| QA | playwright-e2e-test-writer-and-flaky-test-fixer | — | E2E for the slice + negative/idempotency tests; "fails before fix, passes after" (G4/R1). |
| Accessibility | accessible-by-default (S010) | — | Keyboard pipeline + full state coverage audit; scored gate (G5/WFD-01.05). |
| Security | security-agent-skills | — | Review authz, session, input validation; no live secrets. |
| Independent review | production-code-readiness-reviewer / codebase-audit-suite | sx-release-assurance (to build) | Independent diff + evidence review; block on missing test/high risk. Separate context from Builder. |
| Documentation | technical-documentation-auditor-writer | — | Update specs/ADRs/continuity; mark NOT RUN where applicable. |

## Human-gated (cannot be delegated to a skill)
- Founder: approve scope, the backend-introduction ADRs, and the eventual merge/release.
- Qualified engineer: tenant boundaries, durable state, queue/transaction semantics (R3).
- Qualified healthcare/privacy reviewer: before any real-data or regulated-module work (kept synthetic this slice).

## Proprietary overlays still to author (requirements, per routing file)
ward-orchestrator, ward-skill-evaluator, sx-product-architect, sx-tenant-security, sx-integration-engineer, sx-release-assurance, sx-ai-evaluation, wfd-healthcare-governance. (Drafted already: wfd-dental-workflows, sx-white-label-builder, ward-brand-governance — status REVIEW.)
