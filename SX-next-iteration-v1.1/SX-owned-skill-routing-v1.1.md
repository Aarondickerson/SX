# SX — Owned Skill Routing & Readiness
**Date:** 2026-12-13 | **Evidence:** Agensi account library returned 33 entries. Ownership/free use is not installation, license clearance, functional validation or permission. Routing inferred from names and earlier descriptions, not a new inspection of package contents.

| Role | Skill slug / source | Priority | Readiness |
|---|---|---|---|
| Orchestration | [master-orchestrator](https://agensi.io/skills/master-orchestrator) | P0 | Owned/used; evaluate before activation |
| Continuity | [continuity-record](https://agensi.io/skills/continuity-record) | P0 | Owned/used; evaluate before activation |
| Budget | [token-governor](https://agensi.io/skills/token-governor) | P0 | Owned/used; evaluate before activation |
| Registry | [skill-pack-manager](https://agensi.io/skills/skill-pack-manager) | P0 | Owned/used; evaluate before activation |
| Product | [senior-product-manager](https://agensi.io/skills/senior-product-manager) | P0 | Owned/used; evaluate before activation |
| Product alternate | [gnosis-skill-product-management](https://agensi.io/skills/gnosis-skill-product-management) | P1 | Owned/used; evaluate before activation |
| Delivery | [project-phase-manager](https://agensi.io/skills/project-phase-manager) | P0 | Owned/used; evaluate before activation |
| Delivery decisions | [project-management-engine](https://agensi.io/skills/project-management-engine) | P0 | Owned/used; evaluate before activation |
| Delivery alternate | [project-management](https://agensi.io/skills/project-management) | P1 | Owned/used; evaluate before activation |
| Risk | [project-risk-register-analyst](https://agensi.io/skills/project-risk-register-analyst) | P0 | Owned/used; evaluate before activation |
| Architecture | [engineering-workflow-skills-14-senior-engineer-workflows](https://agensi.io/skills/engineering-workflow-skills-14-senior-engineer-workflows) | P0 | Owned/used; evaluate before activation |
| Builder | [dev-agents](https://agensi.io/skills/dev-agents) | P0 | Owned/used; evaluate before activation |
| Delivery review | [build-review-deliver](https://agensi.io/skills/build-review-deliver) | P0 | Owned/used; evaluate before activation |
| Independent reviewer | [production-code-readiness-reviewer](https://agensi.io/skills/production-code-readiness-reviewer) | P0 | Owned/used; evaluate before activation |
| QA | [playwright-e2e-test-writer-and-flaky-test-fixer](https://agensi.io/skills/playwright-e2e-test-writer-and-flaky-test-fixer) | P0 | Owned/used; evaluate before activation |
| Security | [security-agent-skills](https://agensi.io/skills/security-agent-skills) | P0 | Owned/used; evaluate before activation |
| Database review | [supabase-rls-security-auditor](https://agensi.io/skills/supabase-rls-security-auditor) | P0 | Owned/used; evaluate before activation |
| Database audit alternate | [supabase-production-rls-security-pack](https://agensi.io/skills/supabase-production-rls-security-pack) | P1 | Owned/used; evaluate before activation |
| Supply chain | [agent-skill-security-scanner](https://agensi.io/skills/agent-skill-security-scanner) | P0 | Owned/used; evaluate before activation |
| Skill authoring | [agent-workflow-skill-architect](https://agensi.io/skills/agent-workflow-skill-architect) | P0 | Owned/used; evaluate before activation |
| Design system | [ui-library-router](https://agensi.io/skills/ui-library-router) | P0 | Owned/used; evaluate before activation |
| Marketing web | [premium-web](https://agensi.io/skills/premium-web) | P2 | Owned/used; evaluate before activation |
| UX content | [ux-content-designer](https://agensi.io/skills/ux-content-designer) | P0 | Owned/used; evaluate before activation |
| Accessibility | [accessible-by-default-aria-keyboard-and-contrast](https://agensi.io/skills/accessible-by-default-aria-keyboard-and-contrast) | P0 | Owned/used; evaluate before activation |
| DevOps | [infrastructure-devops](https://agensi.io/skills/infrastructure-devops) | P0 | Owned/used; evaluate before activation |
| Observability | [observability-setup-opentelemetry-logs-traces-alerts](https://agensi.io/skills/observability-setup-opentelemetry-logs-traces-alerts) | P0 | Owned/used; evaluate before activation |
| Integration reliability | [webhook-replay-idempotency-contract-gate](https://agensi.io/skills/webhook-replay-idempotency-contract-gate) | P0 | Owned/used; evaluate before activation |
| AI evaluation | [hallucination-guard-design-ai-systems](https://agensi.io/skills/hallucination-guard-design-ai-systems) | P1 | Owned/used; evaluate before activation |
| Release audit | [codebase-audit-production-readiness-suite](https://agensi.io/skills/codebase-audit-production-readiness-suite) | P1 | Owned/used; evaluate before activation |
| Documentation | [technical-documentation-auditor-writer](https://agensi.io/skills/technical-documentation-auditor-writer) | P0 | Owned/used; evaluate before activation |
| Incident response | [incident-runbook-builder](https://agensi.io/skills/incident-runbook-builder) | P1 | Owned/used; evaluate before activation |
| Incident starter | [incident-runbook-starter](https://agensi.io/skills/incident-runbook-starter) | P1 | Owned/used; evaluate before activation |
| Client onboarding | [freelance-client-onboarding-designer](https://agensi.io/skills/freelance-client-onboarding-designer) | P1 | Owned/used; evaluate before activation |

## Coverage and selection rules
Use one primary per job, alternatives only if measured gaps. Master Orchestrator coordinates; Build Review Deliver defines handoff; dev-agents implements bounded code only after stack compatibility check. Security scanner's outbound/tool dependencies require review; use no live secrets. UI Library Router must respect canonical approved design system rather than introducing extra libraries. Audit suite runs scoped in sandbox only. Skills with overlapping project management responsibilities do not independently change scope. Observability excludes sensitive payloads. Hallucination Guard is an evaluation aid, not proof of AI correctness: require labeled synthetic eval sets, unsupported-claim checks, safe fallback and human review. Webhook gate requires signature validation, replay/idempotency and failure/reconciliation tests.

## Remaining ownership gaps
No dedicated enterprise multi-tenant architect or production agent runtime engineer is proven by library names alone. Architecture and runtime roles require qualified engineer review of tenant boundaries, durable state, queue semantics, approvals, timeouts, cancellation and isolation. SRE and AI evaluation now have relevant skills but still require production monitoring and measurable evals. No verified dedicated healthcare legal/compliance, dental integration, telephony, or research specialist package in this snapshot. Use Ward-owned policy overlays and qualified humans, not extra purchases by default. Priority proprietary overlays: ward-orchestrator, ward-skill-evaluator, sx-product-architect, sx-design-system, sx-white-label-builder, sx-tenant-security, sx-integration-engineer, sx-release-assurance, sx-ai-evaluation, wfd-healthcare-governance, wfd-dental-workflows. They remain requirements until authored and tested. OpenSpec is an external framework, not an Agensi ownership entry.
