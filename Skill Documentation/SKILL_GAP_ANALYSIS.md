# SX Core — Agensi skill library gap analysis

**Doc ID:** WARD-GAP-001 · **Date:** 2026-12-13 · **Status:** Analysis / hypotheses — not a production authorization
**Inputs:** live Agensi `my_library` (30 owned skills), `skill-registry.json` (45 candidates), `proprietary-skill-backlog.json` (28 target skills), `INITIAL_SKILL_SECURITY_AUDIT.md` (WARD-AUD-001), `TRUSTED_SKILL_REGISTER.md`.
**Question:** Does the owned library cover what we need to build SX Core correctly, and where are the gaps?

---

## 0. Headline

- **Owned now:** 30 skills (8 free + 22 paid ≈ **$170.51** from balance).
- **Documentation drift (governance gap #0):** the registry, trusted register and WARD-AUD-001 still describe only the original **7** skills. **23 skills — including the two most expensive ($49 Codebase Audit Suite, $15 Master Orchestrator) — are owned but undocumented and unaudited.** ~15 owned skills do not appear in `skill-registry.json` at all.
- **Build layers are well covered.** The painful gaps are in the layers that make SX Core *correct and safe*: **healthcare/PHI governance, integration/reconciliation engineering, AI evaluation, and accessibility** — all P0/recurring acceptance criteria with little or no owned coverage.

---

## 1. What we actually own (by capability)

| Capability | Owned skills | Coverage |
|---|---|---|
| Orchestration / meta | master-orchestrator ($15), skill-pack-manager ($9.50), agent-workflow-skill-architect ($8), build-review-deliver (free), continuity-record ($2.03), token-governor ($7) | **Strong** |
| Skill vetting / provenance | agent-skill-security-scanner (free), security-agent-skills (free) | **Strong** |
| Build / UI | dev-agents ($0.99), ui-library-router ($9.50), premium-web ($6.53), ux-content-designer ($5), engineering-workflow-skills-14 ($9.99) | **Good** |
| Tenant / DB security (RLS) | supabase-production-rls-security-pack ($2), supabase-rls-security-auditor ($5) | **Good** (⚠ Next.js assumptions — we are Vite/React) |
| Review / release assurance | codebase-audit-production-readiness-suite ($49), production-code-readiness-reviewer ($11.99), build-review-deliver (free) | **Strong** (overlapping) |
| QA / testing | playwright-e2e-test-writer-and-flaky-test-fixer ($5) | **Partial** (browser E2E only; no unit/contract test gen) |
| DevOps / SRE / observability | infrastructure-devops ($1), observability-setup-opentelemetry (free), incident-runbook-builder ($0.49), incident-runbook-starter (free) | **Good** |
| Product / project management | project-management (free), project-management-engine (free), project-phase-manager ($8), senior-product-manager ($5), gnosis-skill-product-management ($5), project-risk-register-analyst ($1.99), freelance-client-onboarding-designer ($2.50) | **Over-covered** (7 overlapping) |
| Docs / knowledge | technical-documentation-auditor-writer (free) | **OK** |

---

## 2. Coverage vs the proprietary target map (`proprietary-skill-backlog.json`)

Legend: ✅ covered by owned skills · 🟡 partial · ❌ gap · 🏗 must build in-house (no marketplace fill).

| Target skill | Prio | Scope | Owned coverage | Verdict |
|---|---|---|---|---|
| ward-orchestrator | P0 | global | master-orchestrator, skill-pack-manager, build-review-deliver | ✅ |
| ward-skill-evaluator | P0 | global | agent-skill-security-scanner, security-agent-skills, agent-workflow-skill-architect | ✅ |
| ward-project-delivery | P0 | global | 7 PM/PdM skills | ✅ (redundant) |
| ward-qa-debugging | P0 | global | playwright-e2e, engineering-workflow-14 | 🟡 (no unit/integration/negative-path generator) |
| ward-devops-sre | P0 | tech | infrastructure-devops, observability-setup, incident-runbook-* | ✅ |
| sx-product-architect | P0 | tech | engineering-workflow-14, agent-workflow-skill-architect, + OpenSpec (repo) | ✅ |
| sx-design-system | P0 | tech | ui-library-router, premium-web, ux-content-designer | 🟡 (no accessibility/contrast audit) |
| sx-white-label-builder | P0 | tech | ui-library-router, premium-web (partial) | 🏗 (tenant branding/flags are proprietary) |
| sx-tenant-security | P0 | tech | supabase RLS pack + auditor, security-agent-skills | ✅ (⚠ adapt from Next.js) |
| **sx-integration-engineer** | **P0** | tech | — | **❌ GAP** (no webhook-signature / idempotency / outbox / reconciliation skill) |
| sx-release-assurance | P0 | tech | codebase-audit-suite, production-code-readiness-reviewer, build-review-deliver | ✅ |
| **sx-ai-evaluation** | **P1** | tech | — (token-governor ≠ eval) | **❌ GAP** (no hallucination / unsafe-action / fallback / budget-exhaustion eval) |
| sx-usage-cost-analyst | P1 | tech | token-governor, project-risk-register-analyst | 🟡 (LLM tokens only; no product metering/credits/FinOps) |
| sx-customer-onboarding | P1 | tech | freelance-client-onboarding-designer, project-phase-manager | 🟡 (no data migration / import-reconciliation / export-delete rehearsal) |
| **wfd-healthcare-governance** | **P0** | industry | security-agent-skills (generic only) | **❌ CRITICAL GAP** (no HIPAA / PHI / BAA policy overlay) |
| wfd-dental-workflows | P0 | industry | — | 🏗 (Eaglesoft authority, inquiry≠patient — build in-house) |
| ward-brand-governance | P1 | global | — | 🏗 (no-SX-attribution policy — proprietary) |
| ward-human-editorial | P1 | global | ux-content-designer | 🟡 (no source-verification / humanizer) |
| ward-tci-analyst | P1 | global | project-risk-register-analyst, token-governor | 🟡 |
| **ward-experience-review** | **P1** | global | — | **❌ GAP** (no accessibility / UX-audit / research-synthesis — yet a11y is a recurring acceptance criterion) |
| ward-knowledge-support | P1 | global | technical-documentation-auditor-writer, continuity-record | ✅ |

---

## 3. Gaps that would hinder building SX Core *correctly* (prioritized)

1. **Healthcare / PHI compliance governance — CRITICAL, P0.** `wfd-healthcare-governance` has no owned coverage. PHI handling, BAAs, "no PHI in demo/telemetry/ad pixels," and access gating are legal release blockers in WFD-PRD §8. `security-agent-skills` is generic AppSec, not HIPAA. *Candidates on Agensi:* `compliance-certifications-and-risks` (AG-036), `contract-review-checklist-pack` (AG-035) — not owned.
2. **Integration / reconciliation engineering — P0.** `sx-integration-engineer` is unowned. Eaglesoft, telephony, messaging and ad-platform adapters all need webhook-signature verification, idempotency keys, outbox/event-inbox, replay dedupe, out-of-order and outage handling (WFD-PRD §5, UAT-03/04). Nothing owned targets this; getting it wrong is how "pending shows as confirmed" bugs ship.
3. **AI evaluation & guardrails — P0/P1.** `sx-ai-evaluation` is unowned. SX Intelligence, the AI receptionist and Smile Studio need tested hallucination limits, unsafe-action refusal, human fallback and budget-exhaustion behavior (UAT-05/09). `token-governor` controls spend, not output quality/safety.
4. **Accessibility / UX audit — P1, recurring.** `ward-experience-review` / the a11y half of `sx-design-system` is unowned, yet keyboard + contrast + screen-reader tests are an acceptance criterion on nearly every screen (WFD-01.05). *Candidates:* `product-audit` (AG-025), `user-research-interview-synthesizer` (AG-024).
5. **Product usage metering / FinOps — P1.** Beyond LLM tokens: Smile Studio credit ledger, call minutes, reserve-then-settle, 70/90/100% alerts, hard caps (WFD-07.07). Only partially covered.
6. **Data migration / onboarding rehearsal — P1.** Tenant provisioning, import reconciliation and export/delete rehearsal (WFD-10.06) aren't covered by the freelance-onboarding skill.
7. **Unit/contract test generation — P1.** We own browser E2E (Playwright) but no unit/integration/negative-path generator to satisfy the "regression fails before fix, passes after" bar.

**Build-in-house (no marketplace will fill):** `wfd-dental-workflows` (Eaglesoft authority, inquiry≠patient, no auto-merge), `sx-white-label-builder`, `ward-brand-governance`. Marketplace skills can *assist* but the domain rules are ours.

---

## 4. Redundancy / overspend

- **7 product/project-management skills** (~$27 + 2 free) with heavy overlap. Pick 1–2 (candidate: `senior-product-manager` + the free `project-management-engine`); retire the rest from active use.
- **3 review/readiness skills.** The **$49 Codebase Audit Suite** likely subsumes `production-code-readiness-reviewer` ($12) and the free reviewer — validate overlap before using all three.
- **3 UI skills** (ui-library-router, premium-web, ux-content-designer ≈ $21) overlap for a single design system.
- **2 incident-runbook skills** and **2 Supabase-security skills** — minor, keep (complementary).

Net: an estimated **$40–60** of the $170 is redundant for one project. Not wasted (they're owned), but consolidate which you actually load.

---

## 5. Governance gaps (process)

- **G1 — Stale register.** `skill-registry.json` / `TRUSTED_SKILL_REGISTER.md` / WARD-AUD-001 cover 7 skills; **23 owned skills are undocumented.** Regenerate the register from `my_library`.
- **G2 — Unaudited high-privilege skills.** Several new owned skills (dev-agents, master-orchestrator, codebase-audit-suite, engineering-workflow-14) declare terminal/web/env/filesystem reach and have **not** been through WARD-AUD. None are production-authorized by your own policy. Audit before use on real code.
- **G3 — Stack mismatch.** Supabase RLS packs and some builders assume **Next.js**; SX Core is **Vite + React Router**. `dev-agents` requirements mention `nuxi` (Nuxt). Adapt, don't adopt the implied stack.
- **G4 — No pinned versions/digests.** Still no immutable version/digest for any skill (WARD-SEC-003 open). Skills load fresh each session, so pin + re-audit on change.

---

## 6. Recommendations

**Buy / trial (ask first — these close P0 gaps):**
1. A **healthcare/HIPAA compliance** skill (evaluate `compliance-certifications-and-risks`, `contract-review-checklist-pack`) — or build `wfd-healthcare-governance`.
2. An **integration/webhook/idempotency** skill (search Agensi; none owned) — or build `sx-integration-engineer`.
3. An **AI-evaluation / LLM-guardrails** skill — or build `sx-ai-evaluation`.
4. An **accessibility / UX audit** skill (`product-audit`).

**Build in-house:** `wfd-dental-workflows`, `sx-white-label-builder`, `ward-brand-governance`, product usage-metering.
> **Update 2026-12-13:** the three 🏗 skills are now **drafted** as first-party SKILL.md files in `ward-skills/` (`WARD-SKILL-DENTAL-001`, `WARD-SKILL-WL-001`, `WARD-SKILL-BRANDGOV-001`); status **REVIEW**, runtime authorization **not granted** — see `ward-skills/WARD_SKILL_REGISTER.md`. Product usage-metering remains unbuilt.

**Hygiene:** regenerate the trusted register from `my_library`; run WARD-AUD on the 23 new skills (start with high-privilege ones) before using them on SX Core; consolidate the redundant PM/review/UI sets.

> Caveat: capability coverage is inferred from listings/metadata, not from reading each installed skill's source. "Covered" ≠ "safe" — WARD-AUD still gates production use.
