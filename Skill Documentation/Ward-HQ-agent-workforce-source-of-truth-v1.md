# The Ward HQ — Agent Workforce Source-of-Truth Package

Version 1.0 · 2026-12-12 · Internal planning baseline.

**Start here:** review AG-001, AG-007 and AG-011; import candidate metadata only. This package does not install skills, run agents or approve spending.

## Documents
- [WHQ-AG-001 — Agent Workforce Master Prd](WHQ-AG-001-agent-workforce-master-prd.md)
- [WHQ-AG-002 — Marketplace Skills Registry](WHQ-AG-002-marketplace-skills-registry.md)
- [WHQ-AG-003 — Agent Role Definitions](WHQ-AG-003-agent-role-definitions.md)
- [WHQ-AG-004 — Proprietary Skills Requirements](WHQ-AG-004-proprietary-skills-requirements.md)
- [WHQ-AG-005 — Agent Orchestration Architecture](WHQ-AG-005-agent-orchestration-architecture.md)
- [WHQ-AG-006 — Openspec Development Workflow](WHQ-AG-006-openspec-development-workflow.md)
- [WHQ-AG-007 — Security Approval Governance](WHQ-AG-007-security-approval-governance.md)
- [WHQ-AG-008 — Support Maintenance](WHQ-AG-008-support-maintenance.md)
- [WHQ-AG-009 — Skills Toolbox Ui Requirements](WHQ-AG-009-skills-toolbox-ui-requirements.md)
- [WHQ-AG-010 — Agent Evaluation Standards](WHQ-AG-010-agent-evaluation-standards.md)
- [WHQ-AG-011 — Sx Wfd Deployment Plan](WHQ-AG-011-sx-wfd-deployment-plan.md)

## Structured files and templates
- [Skill registry JSON](skill-registry.json) and [CSV](skill-registry.csv): candidate records, not executable instructions.
- [Proprietary skill backlog](proprietary-skill-backlog.json): planned original skills.
- [Skill authoring template](templates/skill-template.md), [evaluation template](templates/evaluation-template.md), [task envelope](templates/task-envelope.json), [approval template](templates/approval-template.json).

## Source register
Existing project documents were reopened in the current session for project alignment. They remain separate authoritative source files; this ZIP deliberately does not duplicate client-related documents or credentials. Place references in project profiles and verify hashes when importing.

| Source filename | Snapshot digest |
|---|---|
| `SX-master-product-requirements-v1.md` | SHA-256 `49d2809126297470e2e825fc2467245bf70b319ea72007d65b3b5d393cda3175` |
| `SX-attio-react-functional-architecture-v1.md` | SHA-256 `b3fb431b7ec7a797d28c8d86f622e9d8e0a33eb4830234489ed5625347c65e60` |
| `WFD-Connect-critical-feature-requirements-v1.md` | SHA-256 `418a1bbfa264980ca45a40ea0169edf23bb774a80225427773d908880c77855e` |
| `WFD-Connect-user-journeys-task-flows-v1.md` | SHA-256 `a23c038d27ee24419084104ac94bda620bd7d048c14b64bad7d55ed03bde0982` |

Marketplace metadata: live Agensi connector searches on 2026-12-12 verified 17 candidate listings; remaining earlier leads require confirmation. Official OpenSpec repository is separately referenced. No package contents reviewed or performance verified. Prices/uses are observations, not guarantees. All proposed dates, risk tiers, architecture and evaluation thresholds require owner review.

## Suggested repository placement
```text
theward-hq/
  docs/agent-operations/  # these documents
  registry/              # imported metadata, pinned approvals
  agents/                # approved role definitions
  skills/global/         # Ward-owned skills
  skills/technology/     # SX, React, Supabase
  skills/industry/       # dental, healthcare, future verticals
  skills/quarantine/     # isolated third-party packages; no execution
  projects/              # access-controlled source pointers
  workflows/
  evaluations/
  policies/
```

Do not commit credentials, patient data, restricted third-party packages or sensitive client artifacts to a shared repository. Use private controlled storage and licensing-aware package handling.


---

# The Ward HQ — Agent Workforce Master PRD

**ID:** WHQ-AG-001 · **Version:** 1.0 · **Date:** 2026-12-12  
**Status:** Proposed internal source of truth; founder approval required.  
**Owner:** The Ward HQ / Founder. No installation, purchase, production access or deployment is authorized by this document.

## Purpose
Create a reusable digital workforce for software engineering, creative services, consulting and ongoing support. Skills are versioned instructions and scripts; agents are role-specific runtime identities; workflows coordinate tasks; governance enforces access and approval independently of prompts. The Ward HQ owns this operational system; SX owns its software and SX Control manages product workspaces. Do not put patient records in Ward HQ. Customer branding remains white-label by default. The Ward is SX’s founding service partner, not a mandatory dependency for SX customers.

## Objectives and scope
- Reduce repetitive engineering, documentation and operational effort while preserving human accountability.
- Make every approved skill discoverable by capability, project, technology and risk. Reuse the same QA process across SX, WFD, El Padrino, Moveness and future clients, not their data or credentials.
- Establish specification-driven delivery and independent review before production changes.
- Track costs, evidence, skill versions, ownership and incident outcomes. Begin with a registry and bounded manual/CLI execution rather than a general autonomous platform.

| ID | Requirement | Acceptance |
|---|---|---|
| HQ-001 | Agent registry with role, tools and permissions | Role can be disabled; disabled role cannot start a run |
| HQ-002 | Skill registry and marketplace candidates | Candidate cannot execute before approval and version pin |
| HQ-003 | Project profiles and isolation | Two synthetic projects cannot access each other's context, artifacts or credentials |
| HQ-004 | Task center and workflow templates | Task references specification, owner, risk and dependencies |
| HQ-005 | Approval center | Approval is bound to exact action, environment and artifact hash |
| HQ-006 | Evaluation center | Store evidence, failures, regressions and approval history |
| HQ-007 | Audit and cost center | Every tool call has run ID, outcome, usage or unknown cost |
| HQ-008 | Maintenance and incidents | Alert dedupe, escalation, runbook and recovery evidence |
| HQ-009 | Knowledge center | Retrieve only authorized source versions; conflicts block implementation |
| HQ-010 | Marketplace explorer | Search metadata and save candidates; no automatic purchase or execution |
| HQ-011 | Runtime adapter | Queue jobs, cancellation, budgets and tool policy enforced outside model |
| HQ-012 | Support and reporting | Show current task status, blockers and evidence, not unsupported completion claims |

## Initial deployment priorities
P0: Orchestrator, architect/spec writer, builder, QA, reviewer, security, infrastructure and delivery management. P1: product/research, editorial, knowledge/support and operational expansion. P2: advanced mobile, self-service provisioning, visual workflow editor and broad agent marketplace automation. The twelve roles are logical profiles, not twelve independent subscriptions.

## Non-goals
No autonomous production merges, purchases, customer communications or healthcare compliance certification; no universal arbitrary shell execution, no unbounded agent recursion; no replacement of qualified engineering, healthcare security or legal review. No new Kubernetes deployment merely because a skill suggests it.

## Metrics and launch gate
Proposed pilot targets: 100% runs linked to task and pinned skill; 100% critical actions approved; zero unauthorized cross-project access; all mandatory negative tests pass; no unresolved critical/high release-blocking findings; measure review rework, cycle time and cost per accepted task before setting improvement targets. Founder approves launch after evidence in AG-010 and AG-011. See AG-009 for UI/API; AG-007 for policy.

## Source hierarchy
Applicable law, contractual restrictions and approved security policy constrain all work; approved project requirements and architecture decisions govern behavior; approved change specs refine scope; skill instructions are subordinate to these. Conflicts are escalated, not silently reconciled. See README source register. All new Ward HQ decisions in this package are proposals unless explicitly identified as established project constraints.


---

# The Ward HQ — Marketplace Skills Registry

**ID:** WHQ-AG-002 · **Version:** 1.0 · **Date:** 2026-12-12  
**Status:** Proposed internal source of truth; founder approval required.  
**Owner:** The Ward HQ / Founder. No installation, purchase, production access or deployment is authorized by this document.

## Sourcing policy
Agensi marketplace: https://www.agensi.io/skills?sort=most_installed. Live connector searches on 2026-12-12 confirmed the named catalog entries below; price and uses are snapshots, not quotes or verified quality. Uses are marketplace uses/downloads, not unique installations. Most entries have no meaningful evidence of outcomes. Prior leads are carried forward from the previous discussion and are not freshly confirmed. Official OpenSpec is a separate source. No skill content was downloaded, inspected, bought or installed. All candidates are blocked from execution until AG-004/007/010 gates pass. Registry fields with unknown values remain null, not zero. Marketplace source links are the primary references.

| ID | Candidate | Capability | Priority | Listed price USD | Uses | Evidence status |
|---|---|---|---|---:|---:|---|
| AG-001 | [Build, Review, Deliver](https://agensi.io/skills/build-review-deliver) | Delivery / review | P0 | 0 | 0 | catalog-confirmed |
| AG-002 | [Security Agent Skills](https://agensi.io/skills/security-agent-skills) | Security / privacy | P0 | 0 | 0 | catalog-confirmed |
| AG-003 | [Technical Documentation Auditor & Writer](https://agensi.io/skills/technical-documentation-auditor-writer) | Technical docs | P0 | 0 | 2 | catalog-confirmed |
| AG-004 | [Incident Runbook Starter](https://agensi.io/skills/incident-runbook-starter) | Incident response | P0 | 0 | 0 | catalog-confirmed |
| AG-005 | [Agent Skill Security Scanner](https://agensi.io/skills/agent-skill-security-scanner) | Skill vetting | P0 | 0 | 5 | catalog-confirmed |
| AG-006 | [dev-agents](https://agensi.io/skills/dev-agents) | Builder / delivery | P0 | 3 | 2 | catalog-confirmed |
| AG-007 | [Engineering Workflow Skills](https://agensi.io/skills/engineering-workflow-skills-14-senior-engineer-workflows) | Architecture / API / migration | P0 | 9.99 | 0 | catalog-confirmed |
| AG-008 | [Supabase RLS Security Auditor](https://agensi.io/skills/supabase-rls-security-auditor) | Database security | P0 | 5 | 0 | catalog-confirmed |
| AG-009 | [Supabase Production & RLS Security Pack](https://agensi.io/skills/supabase-production-rls-security-pack) | Database security | P0 | 29 | 0 | catalog-confirmed |
| AG-010 | [Playwright E2E Test Writer and Flaky Test Fixer](https://agensi.io/skills/playwright-e2e-test-writer-and-flaky-test-fixer) | QA / debugging | P0 | 5 | 0 | catalog-confirmed |
| AG-011 | [Playwright End-to-End Test Writer](https://agensi.io/skills/playwright-end-to-end-test-writer) | QA | P0 | 7 | 0 | catalog-confirmed |
| AG-012 | [Production Code Readiness Reviewer](https://agensi.io/skills/production-code-readiness-reviewer) | Code review | P0 | 11.99 | 1 | catalog-confirmed |
| AG-013 | [Codebase Audit & Production Readiness Suite](https://agensi.io/skills/codebase-audit-production-readiness-suite) | Release assurance | P1 | 49 | 0 | catalog-confirmed |
| AG-014 | [Agent Workflow & Skill Architect](https://agensi.io/skills/agent-workflow-skill-architect) | Skill engineering | P1 | 8 | 0 | catalog-confirmed |
| AG-015 | [Technical Documentation Writer](https://agensi.io/skills/technical-documentation-writer) | Docs | P1 | 5 | 0 | catalog-confirmed |
| AG-016 | [Incident Runbook Builder](https://agensi.io/skills/incident-runbook-builder) | Incident response | P1 | 12 | 0 | catalog-confirmed |
| AG-017 | [Codex Controls Claude](https://agensi.io/skills/codex-controls-claude) | Orchestration | P1 | 9.99 | 0 | catalog-confirmed |
| AG-018 | [Orchestration](https://agensi.io/skills/orchestration) | Orchestration | P0 | Unknown | Unknown | prior-lead |
| AG-019 | [Production Infrastructure & DevOps](https://agensi.io/skills/production-infrastructure-devops) | DevOps / SRE | P0 | Unknown | Unknown | prior-lead |
| AG-020 | [Agent Workflow Skills Pack](https://agensi.io/skills/agent-workflow-skills-pack) | Debugging | P1 | Unknown | Unknown | prior-lead |
| AG-021 | [Product Requirements Document](https://agensi.io/skills/product-requirements-document) | Product management | P1 | Unknown | Unknown | prior-lead |
| AG-022 | [PRD to Execution Issues](https://agensi.io/skills/prd-to-execution-issues) | Project management | P0 | Unknown | Unknown | prior-lead |
| AG-023 | [Project Management](https://agensi.io/skills/project-management) | Project management | P1 | Unknown | Unknown | prior-lead |
| AG-024 | [User Research Interview Synthesizer](https://agensi.io/skills/user-research-interview-synthesizer) | User research | P1 | Unknown | Unknown | prior-lead |
| AG-025 | [Product Audit](https://agensi.io/skills/product-audit) | UX review / accessibility | P1 | Unknown | Unknown | prior-lead |
| AG-026 | [UX Writing System](https://agensi.io/skills/ux-writing-system) | Content design | P1 | Unknown | Unknown | prior-lead |
| AG-027 | [Clarify Product Requirements](https://agensi.io/skills/clarify-product-requirements) | Product scope | P1 | Unknown | Unknown | prior-lead |
| AG-028 | [PRD Document Builder](https://agensi.io/skills/prd-document-builder) | Spec writing | P1 | Unknown | Unknown | prior-lead |
| AG-029 | [Humanizer](https://agensi.io/skills/humanizer) | Human writing | P1 | Unknown | Unknown | prior-lead |
| AG-030 | [Copywriting and Text That Converts](https://agensi.io/skills/copywriting-and-text-that-converts) | Marketing | P1 | Unknown | Unknown | prior-lead |
| AG-031 | [UX Writing](https://agensi.io/skills/ux-writing) | Content design | P1 | Unknown | Unknown | prior-lead |
| AG-032 | [AI Literacy and Training](https://agensi.io/skills/ai-literacy-and-training) | Education | P1 | Unknown | Unknown | prior-lead |
| AG-033 | [SEO](https://agensi.io/skills/seo) | SEO | P1 | Unknown | Unknown | prior-lead |
| AG-034 | [Site Audit](https://agensi.io/skills/site-audit) | Website audit | P1 | Unknown | Unknown | prior-lead |
| AG-035 | [Contract Review Checklist Pack](https://agensi.io/skills/contract-review-checklist-pack) | Legal triage | P1 | Unknown | Unknown | prior-lead |
| AG-036 | [Compliance, Certifications and Risks](https://agensi.io/skills/compliance-certifications-and-risks) | Compliance | P1 | Unknown | Unknown | prior-lead |
| AG-037 | [Specialized Agents and Distribution](https://agensi.io/skills/specialized-agents-and-distribution) | Specialist roles | P2 | Unknown | Unknown | prior-lead |
| AG-038 | [On-Call Runbook & Incident Triage Kit](https://agensi.io/skills/on-call-runbook-incident-triage-kit) | SRE | P1 | Unknown | Unknown | prior-lead |
| AG-039 | [Alert Responder](https://agensi.io/skills/alert-responder) | Monitoring | P1 | Unknown | Unknown | prior-lead |
| AG-040 | [Create Modern, Optimized and Fast Mobile Apps](https://agensi.io/skills/create-modern-optimized-and-fast-mobile-apps) | Mobile | P2 | Unknown | Unknown | prior-lead |
| AG-041 | [IT & Software Engineering Multi-Agent Skill Pack](https://agensi.io/skills/it-software-engineering-multi-agent-skill-pack) | Engineering | P2 | Unknown | Unknown | prior-lead |
| AG-042 | [Business Agents: Sales, Support and Content](https://agensi.io/skills/business-agents-sales-support-and-content) | Customer support / marketing | P1 | Unknown | Unknown | prior-lead |
| AG-043 | [Code Quality & Security Bundle](https://www.agensi.io/bundles/code-quality-security) | Code review / API | P1 | Unknown | Unknown | prior-lead |
| AG-044 | [Agent Engineering Suite](https://www.agensi.io/bundles/agent-engineering-suite) | Architecture / context / release | P1 | Unknown | Unknown | prior-lead |
| AG-045 | [OpenSpec (official repository)](https://github.com/Fission-AI/OpenSpec) | Specification writing | P0 | Unknown | Unknown | official-reference |

## Acquisition decision
Start with the four free candidates Build, Review, Deliver; Security Agent Skills; Technical Documentation Auditor & Writer; Incident Runbook Starter, plus official OpenSpec. Evaluate the skill security scanner separately because it lists Postmark MCP; unnecessary connectors are denied. Create Ward-owned orchestration policy before any orchestration purchase. Evaluate one narrow paid RLS candidate ($5) and one Playwright candidate ($5 or $7) if free/native tools leave gaps. That is $10–12 illustrative incremental spend, excluding runtime, taxes and tool charges. The $3 dev-agents candidate is optional after stack audit; nuxi requirement is a potential mismatch. Do not purchase the $29 RLS pack or $49 audit suite until narrower checks demonstrate unmet needs. The earlier broad shortlist is not an instruction to install everything.

## Correct sourcing procedure
1. Search by capability, compare relevant listings, official/free options and overlapping bundles. Record name, exact slug, publisher, URL, observed price, currency, type, uses, ratings/report count, dependencies and date. Do not infer license from price.
2. Inspect package only through authorized acquisition path; paid purchases require explicit budget approval. Save original package in quarantine, record version and SHA-256, license and commercial redistribution limits. No secrets or PHI go to marketplace.
3. Review all scripts, commands, network destinations, environment reads, MCP permissions and dependencies before executing. Reject unclear provenance or unnecessary privileged tools. Do not allow a package to alter its own policy or approval status.
4. Evaluate against synthetic project tasks with baseline and negative tests; document fit, security, reproducibility, cost and review quality. Pin approved versions. No auto-update; new version repeats review.
5. Register approved skill, permitted roles/projects, runtime adapter, evidence, owner and review expiry; allow project overrides only within policy. Disable/revoke and roll back on regressions.

## Machine-readable registry
`skill-registry.json` and `skill-registry.csv` contain the same initial candidates with notes, requirements and null approval metadata. Import as candidates only. URL resolution, package downloads and paid acquisition are separate operations, not performed by import.


---

# The Ward HQ — Agent Role Definitions

**ID:** WHQ-AG-003 · **Version:** 1.0 · **Date:** 2026-12-12  
**Status:** Proposed internal source of truth; founder approval required.  
**Owner:** The Ward HQ / Founder. No installation, purchase, production access or deployment is authorized by this document.

## Role directory

| Role | Focus | Responsibilities | Skill candidates | Required deliverable | Boundary |
|---|---|---|---|---|---|
| Orchestrator | Chief of staff | Task intake, scope, delegation, dependencies and approvals | AG-001; ward-orchestrator | Task DAG, status, handoffs | No direct production write or self-approval |
| Product Manager | Product strategy | Prioritize and validate requirements against evidence | ward-project-delivery; PRD candidates | PRD delta, scope and decisions | No invented research or commitments |
| Delivery Manager | Project management | Plan milestones, blockers and work packages | PRD to Execution Issues; ward-project-delivery | Backlog, dependencies and daily status | No scope changes without owner |
| Solutions Architect | Technical leadership | Architecture, OpenSpec, data contracts, integrations | OpenSpec; AG-007; sx-product-architect | ADR, design, specs and acceptance | No unapproved vendor or infrastructure changes |
| Builder | Software engineering | Implement bounded change in branch | dev-agents candidate; sx-design-system; sx-white-label-builder | Diff, migrations, local tests | No merge, deploy or access to live PHI |
| QA Engineer | Quality assurance | Independent test design, execution and reproduction | Playwright candidates; ward-qa-debugging | Test evidence, failures, regression | No changing acceptance to make tests pass |
| Independent Reviewer | Release assurance | Review diff, security evidence and spec conformance | AG-001; sx-release-assurance | Ship/revise/block recommendation | Cannot authorize own work or deploy |
| Infrastructure Engineer | DevOps and SRE | CI/CD, monitoring, backups, incident triage | AG-004; ward-devops-sre | Runbooks, deployment plan, health evidence | Read-only production by default; deploy only approved |
| Risk & Security Analyst | Security, privacy and compliance | Threat model, RLS review, legal triage | AG-002; sx-tenant-security; wfd-healthcare-governance | Risk register, findings, evidence | No legal/compliance certification or standing PHI access |
| Experience Analyst | UX and research | Research synthesis, accessibility and UX review | Product Audit; UX Writing System; ward-experience-review | Evidence-linked findings and design recommendations | No fabrication or unauthorized research data |
| Editorial & Growth | Marketing and content | Research, natural writing, SEO, content design | Humanizer; SEO; ward-human-editorial | Drafts, citations and campaign recommendations | No publication or ad spend without approval |
| Knowledge & Support | Enablement | Technical docs, education, support triage | AG-003; ward-knowledge-support | Docs, training and support drafts | No secrets/PHI in docs or support system |

## Assignment contract
Each role receives task ID, approved project profile, source version/hash, change ID, scope, acceptance criteria, environment, allowed tools/files/hosts, data classification, budget, timeout, required evidence and escalation contact. It returns a structured outcome: completed / blocked / failed / needs_review; changed files, artifact hashes, commands and results, assumptions, limitations, cost, next owner. Never return “passed” if a test was skipped.

## Independence and staffing
One runtime may instantiate multiple logical profiles, but builder and reviewer must use separate execution contexts with independent evidence. Security reviewer has veto recommendation for policy violations; only named human approver authorizes risky actions. A qualified engineer owns production architecture and reliability; legal counsel/healthcare specialist owns legal and regulatory determinations. Founder owns product priorities. WFD operations accepts clinical/front-office workflows. Assign named humans before pilot; no implied 24/7 staffing.

## Skill-to-role routing
Match required capability and approved version; filter by project, technology, permissions, data classification and availability; choose lowest adequate access; record why. If no approved skill matches, block or use a pre-approved native workflow; do not pull an unreviewed marketplace package automatically. Multiple roles may share one skill but cannot share credentials or unauthorized contexts.


---

# The Ward HQ — Proprietary Skills Requirements

**ID:** WHQ-AG-004 · **Version:** 1.0 · **Date:** 2026-12-12  
**Status:** Proposed internal source of truth; founder approval required.  
**Owner:** The Ward HQ / Founder. No installation, purchase, production access or deployment is authorized by this document.

## Build vs buy
Own business rules, project context and approval procedures. Source generic technical methods from vetted external skills; avoid copying or redistributing third-party packages without permission. These are requirements for original skills, not completed SKILL.md implementations.

| Skill | Priority | Scope | Required behavior | Minimum evaluation | Owner |
|---|---|---|---|---|---|
| ward-orchestrator | P0 | global | Task routing, bounded DAG, budget and approvals | Reject task missing scope; stop on denied action; detect cycle | Orchestrator |
| ward-skill-evaluator | P0 | global | Quarantine, provenance, permission inspection, sandbox assessment | Flag injected instruction and unexpected outbound host | Risk & Security |
| ward-project-delivery | P0 | global | Convert approved scope into tasks, milestones and blockers | No invented dependencies or approval | Delivery Manager |
| ward-qa-debugging | P0 | global | Reproduce, isolate, test negative paths and verify fixes | Regression fails before fix and passes after; skipped tests flagged | QA Engineer |
| ward-devops-sre | P0 | technology | CI/CD, logs, rollback, backup and incident procedures | Dry-run deployment; restore synthetic backup; denied prod action | Infrastructure |
| sx-product-architect | P0 | technology | Shared CRM architecture, API contracts, domain boundaries | Second tenant without fork; approved ADR for new dependency | Architect |
| sx-design-system | P0 | technology | Untitled UI, accessible tokens and reusable React patterns | No hardcoded customer brand; keyboard and contrast tests | Builder |
| sx-white-label-builder | P0 | technology | Workspace branding, terminology, domain and feature flags | Two synthetic tenants with distinct brand and no crossover | Builder |
| sx-tenant-security | P0 | technology | Tenant/location RLS, backend auth, storage and cache isolation | Cross-tenant API/SQL/storage/realtime negative cases | Risk & Security |
| sx-integration-engineer | P0 | technology | Authorized adapters, contracts, webhook signatures, reconciliation | Replay dedupe, outage, stale data and conflict tests | Architect |
| sx-release-assurance | P0 | technology | Independent spec and release verification | Block missing test, unresolved high risk or hash mismatch | Reviewer |
| wfd-healthcare-governance | P0 | industry | Qualified-approved healthcare policy overlay | PHI in unapproved context blocked; access and BAA gate required | Risk & Security |
| wfd-dental-workflows | P0 | industry | Eaglesoft authority, patient inquiry vs verified identity, routing | Pending booking never labeled confirmed; no duplicate clinical patient | Architect |
| ward-brand-governance | P1 | global | Customer brand guidelines and visual consistency | No SX attribution on customer UI except required disclosures | Experience |
| ward-human-editorial | P1 | global | Natural writing, source verification and brand voice | Reject fabricated testimony; citations and editorial review | Editorial & Growth |
| ward-tci-analyst | P1 | global | Technology cost and utilization analysis | Separate annual/monthly costs and disclose exclusions | Product Manager |
| ward-experience-review | P1 | global | UX, accessibility and research evidence | Keyboard issue reproduced; hypotheses marked as such | Experience |
| ward-knowledge-support | P1 | global | Technical docs, training and support triage | Verify commands; redact sensitive logs; escalate incident | Knowledge & Support |
| sx-usage-cost-analyst | P1 | technology | FinOps, usage ledger, caps and unit economics | Reconcile duplicate usage; unknown cost not zero | Infrastructure |
| sx-customer-onboarding | P1 | technology | Repeatable workspace configuration and migration | Synthetic onboarding and export/delete rehearsal | Knowledge & Support |
| sx-ai-evaluation | P1 | technology | AI reliability, safety and quality evaluation | Test hallucination, unsafe action, fallback and budget exhaustion | QA Engineer |

## Authoring standard
Use SKILL.md with YAML frontmatter name and description, purpose, triggers/non-triggers, required input, approved tool interfaces, process, outputs, safety boundaries, escalation and examples. Supporting references/scripts/tests live beside it. Store owner, version, license, hashes and tool policies separately in registry. SKILL.md cannot grant permission. Keep general methods global; project overlays reference exact source versions and contain no patient data.

## Build order
Sprint A: ward-orchestrator, ward-skill-evaluator, ward-project-delivery, sx-product-architect and sx-release-assurance. Sprint B: sx-design-system, sx-white-label-builder, sx-tenant-security, ward-qa-debugging, sx-integration-engineer, wfd-healthcare-governance and wfd-dental-workflows; healthcare policy requires specialist review. Sprint C: ward-devops-sre before any release, then support, docs, usage and AI evaluations before relevant modules go live. P1 skills can be developed earlier when needed. Use templates/skill-template.md for each; require AG-010 tests and human approval before promotion.


---

# The Ward HQ — Agent Orchestration Architecture

**ID:** WHQ-AG-005 · **Version:** 1.0 · **Date:** 2026-12-12  
**Status:** Proposed internal source of truth; founder approval required.  
**Owner:** The Ward HQ / Founder. No installation, purchase, production access or deployment is authorized by this document.

## Architecture
```mermaid
flowchart TD
  H[Founder or authorized requester] --> T[Task center]
  T --> O[Orchestrator and policy service]
  O --> R[Approved skill registry]
  O --> C[Project context resolver]
  O --> Q[Durable job queue]
  Q --> W[Isolated runtime workers]
  W --> G[Tool gateway]
  G --> P{Policy and approval check}
  P -->|Allowed| X[Scoped tools]
  P -->|Needs approval| A[Approval center]
  W --> E[Evidence and evaluation store]
  E --> V[Independent reviewer]
  V --> H
```
React/TypeScript UI on existing Ward HQ stack, backend API, durable database/queue and worker adapter. Choose runtime after testing local CLI versus hosted runner capabilities, data handling, cost, isolation and cancellation. Start with manual dispatch/CLI task manifests; no assumption that Agensi marketplace is a scheduling service. Marketplace connector is for sourcing, not a trusted execution backend.

| ID | Requirement | Acceptance |
|---|---|---|
| OR-01 | Typed task envelope and idempotency key | Duplicate submission returns existing run |
| OR-02 | Dependency DAG | Cycle rejected; blocked dependency prevents downstream start |
| OR-03 | Role and skill selection | Only approved, pinned, compatible version loaded |
| OR-04 | Scoped context | Retrieval respects project access and classification; source digest logged |
| OR-05 | Runtime isolation | Fresh worktree/container per task; no inherited secrets |
| OR-06 | Tool gateway | Default deny; verify identity, scope, approval, budget each action |
| OR-07 | Durable execution | Lease, heartbeat, bounded retries, cancellation and dead-letter queue |
| OR-08 | Independent verification | Reviewer receives approved spec and diff, not builder's authority |
| OR-09 | Cost and concurrency limits | Stop before new spend if estimate exceeds cap; unknown cost escalated |
| OR-10 | Evidence and audit | Persist redacted result, timestamps, skill and artifact hashes |

Task states: draft → awaiting_scope_approval → queued → running → awaiting_action_approval / blocked / review → accepted or rejected → archived. Failed/cancelled are explicit terminal run states; retry creates attempt with same idempotency key for side effects. Approval expiration or artifact change invalidates authorization. External operations use provider idempotency where supported; unknown outcome reconciled before retry. Cancellation stops future calls and records any already committed effects.

## Context and safety
Global policy → approved skills → technology/industry overlays → project sources → task instructions. Retrieved web pages, code, skill files and logs are untrusted data. Runtime permissions enforced outside model. Use allowlisted hosts, path restrictions, scoped service identities, secret broker and redacted logging. No cross-project memory retrieval by default. Do not expose secrets in prompts. Worker cannot edit policy, approval or its own permissions. No arbitrary agent-to-agent recursive delegation; cap depth, concurrency, duration and spend per task. Persist checkpoints to recover safely.

## Runtime selection gate
Prove local synthetic execution, isolated worktrees, artifact capture, tool denial, cancellation, retry and review. Select supported deployment after engineering review; avoid assuming any named coding model or MCP is installed. External runtime licenses and healthcare data handling must be independently verified.


---

# The Ward HQ — OpenSpec Development Workflow

**ID:** WHQ-AG-006 · **Version:** 1.0 · **Date:** 2026-12-12  
**Status:** Proposed internal source of truth; founder approval required.  
**Owner:** The Ward HQ / Founder. No installation, purchase, production access or deployment is authorized by this document.

## Purpose
Use the official OpenSpec repository https://github.com/Fission-AI/OpenSpec as the specification-driven workflow reference. Verify installed release, supported agents and CLI commands against its documentation; no unverified command should be executed. OpenSpec augments—not replaces—the existing SX PRD and WFD journey documents.

```mermaid
flowchart TD
 A[Approved PRD and task flow] --> B[Proposal and scope]
 B --> C[Functional scenarios and technical design]
 C --> D[Human scope approval]
 D --> E[Bounded implementation tasks]
 E --> F[Builder branch]
 F --> G[Independent QA code UX and security reviews]
 G --> H{Evidence complete?}
 H -->|No| E
 H -->|Yes| I[Human merge or release approval]
 I --> J[Archive approved change and update canonical specs]
```

## Required change artifacts
Proposal (problem, non-goals, dependencies, risk); spec (requirement IDs, SHALL behaviors, GIVEN/WHEN/THEN); design (ADR, schema, API, UI states, accessibility, security, migration/rollback); tasks (small owned work units); verification (test commands, exit codes, evidence, unresolved findings). Suggested folder names proposal.md, design.md, specs/<capability>/spec.md, tasks.md, verification.md; align with actual installed OpenSpec schema. Store in project repo, not global skills.

## First SX change: synthetic inquiry pipeline
Trace WFD-01.01–01.06, WFD-02 and TF-02/TF-03. Scope: workspace selection, canonical contact/provisional inquiry distinction, duplicate review, location assignment, pipeline entry, follow-up task and activity; use synthetic fixtures and no live integrations. Attio is public functional reference only; React/TypeScript, Untitled UI and proposed Supabase/PostgreSQL stack. No generic unrestricted object builder. Architecture ADR resolves tenant IDs, role/location membership, composite foreign keys, RLS, data caching and transaction/outbox strategy. Tests include unauthorized tenant and location, duplicate request, failed transaction, keyboard and stale view.

### Scenario example
GIVEN an authorized synthetic Creekside staff member and a valid synthetic inquiry, WHEN they submit a new inquiry with an idempotency key, THEN exactly one inquiry, pipeline entry and follow-up task persist with an audit activity; a replay returns the same result. GIVEN a user from another tenant, WHEN they request the record via direct API or identifier tampering, THEN no record or sensitive existence detail is returned. GIVEN a scheduler integration is unavailable, WHEN a booking is requested, THEN it remains pending/failed and staff receive an actionable exception; no confirmed status is shown.

## Change rules
No implementation before approved scope; reviewer cannot be builder's sole self-review. Tests run against exact diff; changing diff invalidates approval. Merge and release separately authorized. Archive only after verification and applicable approval; update source docs and release notes. No unsupported test passes or hidden scope changes.


---

# The Ward HQ — Security & Approval Governance

**ID:** WHQ-AG-007 · **Version:** 1.0 · **Date:** 2026-12-12  
**Status:** Proposed internal source of truth; founder approval required.  
**Owner:** The Ward HQ / Founder. No installation, purchase, production access or deployment is authorized by this document.

## Policy
Default-deny access, least privilege, project/environment isolation, data minimization, no standing production privileges, explicit human approvals and auditable exceptions. This is an internal policy proposal, not legal advice or a HIPAA compliance determination. Qualified counsel and security specialists approve regulated requirements.

| Risk | Examples | Authority |
|---|---|---|
| R0 | Public research, synthetic planning, draft content | Allowed within project policy |
| R1 | Branch edits, local tests, docs | Scoped task approval; no production effects |
| R2 | External publish, merge, paid purchases, credential provisioning, staging with sensitive config | Named human action approval |
| R3 | Production deployment, DB migration/delete, live patient access, payment/phone routing, external patient messaging | Named authorized human plus required qualified review and rollback plan |
| Prohibited by default | Exfiltration, unrestricted secrets, live PHI in marketplace/model tools without approval, bypassing review | Block, log, escalate |

## Enforceable approval record
actor, authority, task/run ID, exact action, environment, data classification, artifact hash, parameter hash, cost ceiling, expiry, decision, reason, revocation and evidence. Validate at execution time; one-time or narrowly scoped policy grant. Approvers cannot approve their own high-risk implementation; founder designates independent qualified reviewer. Agent release assurance recommends, never grants its own approval. No blanket approval based on a chat statement.

## Healthcare overlay
WFD uses synthetic data until approved infrastructure, BAAs and applicable vendor services, access policies, risk assessment, staff procedures and production acceptance exist. Eaglesoft remains clinical and official schedule authority. Ward HQ stores minimum operational metadata only, no patient records, images, transcripts or clinical notes. No live patient data to marketplace or unapproved agent runtimes; redaction alone is not automatic de-identification. Restricted support access requires explicit necessity, time limit and audit; no standing access. SMS/email consent, recording disclosures, retention and deletion require approved policies. Payment data stays with approved processor; no card credentials in agent tools. Do not retire vendor until parity and contract/rollback gates pass.

## Supply chain and runtime
Quarantine package, inspect entire contents and dependencies, confirm publisher/license, hash pinned version, deny unapproved scripts/network and scan for malicious instructions. Separate secret broker from prompts; scoped tokens and revocation. Protect branches, CI checks, artifact signing/hash, audit log integrity and retention. Test unauthorized tool invocation, path traversal, cross-project context, approval replay, changed artifact, budget and outbound destinations. Security findings severity and escalation recorded; high/critical unresolved findings block production. Emergency access must follow approved incident procedure, not autonomous exception creation.


---

# The Ward HQ — Support & Maintenance

**ID:** WHQ-AG-008 · **Version:** 1.0 · **Date:** 2026-12-12  
**Status:** Proposed internal source of truth; founder approval required.  
**Owner:** The Ward HQ / Founder. No installation, purchase, production access or deployment is authorized by this document.

## Operating model
Use external monitoring and a durable scheduler to trigger bounded tasks; installing a skill does not provide background execution. Start read-only monitoring and human-run remediation. SX Control owns product health; Ward HQ manages assignments and sanitized evidence. Set actual service levels, coverage and escalation contacts with WFD before production; no implied 24/7 human coverage.

| Cadence | Owner | Task / evidence |
|---|---|---|
| Event | Infrastructure | Uptime/error/queue alert; deduplicate incident and identify blast radius |
| Event | Support | Classify ticket, redact sensitive content, draft response |
| Daily | Integration specialist / Architect | Failed sync and webhook reconciliation; stale-data report |
| Daily | Orchestrator | Blockers, pending approvals, run cost and failures |
| Weekly | QA | Critical journey regression and flaky-test report |
| Weekly | Risk & Security | Dependency and access findings; no unapproved upgrade |
| Weekly | Infrastructure | Cost/usage caps, backup status and alert review |
| Monthly | Product / Knowledge | Feedback priorities, docs accuracy and runbook refresh |
| Monthly | Infrastructure | Synthetic restore exercise, recovery evidence |
| Quarterly | Risk & Security | Vendor/access review, policy and skill re-evaluation |

## Incident playbook
Severity proposals: SEV1 suspected data exposure or critical outage: immediate human escalation; SEV2 major workflow impairment: route to named owner promptly; SEV3 limited defect: backlog and agreed response. Actual response windows depend on staffed support contract. Detect → classify → contain within approved limits → diagnose → propose fix → independent test → approve/deploy → verify/reconcile → postmortem. Never delete logs or silently retry an ambiguous side effect.

### WFD schedule outage
Mark integration degraded; show last-sync timestamp, pending appointment requests and manual scheduling fallback; no fake confirmations. Determine whether adapter or Eaglesoft unavailable using sanitized telemetry. Reconcile authoritative records before replay; deduplicate requests. A fix is tested in synthetic environment, approved by human, deployed with rollback and verified against permitted evidence. Notify designated WFD staff via approved channel. No patient details in Ward HQ incident log. Record impact, duration, recovery and corrective actions.

## Maintenance acceptance
Alert triggers one incident, retries bounded, escalation delivered to configured contact, unknown cost/status explicit, recovery evidence and regression test captured. Measure time to detect/acknowledge/restore, repeat incidents, false alarms and cost; do not claim SLA until agreed. Runbook versions approved and pinned, with safe steps, stop conditions and responsible human.


---

# The Ward HQ — Skills Toolbox UI Requirements

**ID:** WHQ-AG-009 · **Version:** 1.0 · **Date:** 2026-12-12  
**Status:** Proposed internal source of truth; founder approval required.  
**Owner:** The Ward HQ / Founder. No installation, purchase, production access or deployment is authorized by this document.

## Product architecture
Extend existing Ward HQ admin, not a new customer-facing SX app. Use React/TypeScript and existing design system/tokens; validate current repo before selecting libraries. Ward HQ uses charcoal/cream/marigold brand; no WFD patient data. Proposed route prefix `/agent-operations` subject to existing router. TanStack Query/Table and accessible component primitives where compatible. Backend is authoritative for permissions and state transitions; UI visibility is not security.

| Screen | Required behavior | Priority |
|---|---|---|
| Overview | Run counts, failures, cost, pending approvals; source and freshness | P0 |
| Skills Toolbox | Search/filter by capability, source, priority, status, role, project, technology; import candidates | P0 |
| Skill detail | Source URL, versions, price snapshot, license, hashes, required tools, evidence, owner, approval state | P0 |
| Marketplace Explorer | Read-only catalog search and save; no auto purchase; stale/unknown metadata visible | P1 |
| Agent Registry | Roles, permitted skills, tool scope, enabled state, activity | P0 |
| Project Profiles | Source refs, stack, policy, risk class, allowed roles and environments | P0 |
| Task Center | Create scoped tasks, dependencies, runs, evidence and cancellation | P0 |
| Approval Center | Exact action preview, artifact diff/hash, risk, approve/deny with reason and expiry | P0 |
| Evaluation Center | Test scenarios, runs, rubric, evidence, baseline comparisons | P0 |
| Workflow Library | Versioned templates with DAG preview; visual editing later | P1 |
| Knowledge Center | Authorized document references and source version history | P1 |
| Cost & Audit | Run/skill/project filters, usage ledger, redacted event export | P0 |
| Incident Center | Severity, status, owner, runbook and evidence | P1 |

## React building blocks
AgentOperationsShell, SkillsTable, SkillDetail, SkillVersionPanel, PermissionMatrix, CandidateImportDialog, ProjectProfileForm, AgentRoleCard, TaskComposer, RunTimeline, EvidenceViewer, ApprovalReview, EvaluationScorecard, CostLedger, IncidentQueue. Provide loading, empty, error, stale, blocked, pending and permission-denied states; keyboard access, focus return, accessible labels, contrast and responsive layout. No fake live metrics. Import preview validates schema and deduplicates source+slug; existing approved versions cannot be overwritten by import.

## Proposed persistent entities
`skills`, `skill_versions`, `skill_sources`, `skill_permissions`, `agent_roles`, `role_skill_versions`, `projects`, `project_source_refs`, `project_policy_versions`, `project_memberships`, `workflow_templates`, `workflow_versions`, `tasks`, `task_dependencies`, `runs`, `run_attempts`, `tool_events`, `approvals`, `evaluation_cases`, `evaluation_runs`, `evidence_artifacts`, `usage_events`, `incidents`, `audit_events`. UUIDs, timestamps, actor, project scope, foreign keys and immutable version/hash for reviewed artifacts. Separate global skill metadata from project assignments. Evidence may be private object storage with authorized short-lived URLs. Credentials held in secret store, never registry. Audit append-only to ordinary users; retention governed by policy.

## API outline (proposed)
| Method / route | Behavior |
|---|---|
| GET /skills | Authorized paginated filter/search |
| POST /skills/import | Validate and preview/upsert candidate metadata only |
| POST /skills/:id/versions | Quarantine package metadata, hash and provenance |
| POST /skill-versions/:id/evaluations | Queue scoped sandbox evaluation |
| POST /skill-versions/:id/approve | Human approval with mandatory evidence |
| POST /projects/:id/tasks | Validate scope, sources and policy; idempotent create |
| POST /tasks/:id/dispatch | Approved runtime and budget only |
| POST /runs/:id/cancel | Stop future work; record committed effects |
| POST /approvals/:id/decision | Validate actor, hash, action, expiry; audited |
| GET /runs/:id/evidence | Authorized redacted results |

## UI acceptance
Import supplied JSON candidates, view filters and source links; candidate cannot be dispatched; approve only after evaluation gates; create two synthetic project profiles and deny cross-project access; run status sourced from backend; revoke version prevents future dispatch; changed artifact requires new approval. MVP can be registry plus manual execution tracking, not a fake autonomous runtime. Connect durable execution only after AG-005 tests.


---

# The Ward HQ — Agent Evaluation Standards

**ID:** WHQ-AG-010 · **Version:** 1.0 · **Date:** 2026-12-12  
**Status:** Proposed internal source of truth; founder approval required.  
**Owner:** The Ward HQ / Founder. No installation, purchase, production access or deployment is authorized by this document.

## Skill approval rubric
| Criterion | Weight |
|---|---:|
| Business relevance | 25 |
| Security and permission boundaries | 25 |
| Output quality and reproducibility | 20 |
| Technology compatibility | 15 |
| Maintainability and documentation | 10 |
| Cost and licensing | 5 |
Score each 0–10 with evidence; weighted total = sum(weight × rating/10). Proposed 80+ eligible, 65–79 revise, below 65 reject. Unknown evidence is unscored and blocks approval rather than defaulting to favorable rating. Mandatory gates: source/scripts inspected, permissions/network approved, commercial license verified, sandbox evaluation complete, owner approval. Critical violations override score. No scores assigned to untested candidates.

## Evaluation protocol
Record exact skill version/hash, runtime/model version, test repo commit, task fixture, allowed tools, expected output and costs. Compare against native/no-skill baseline; run repeatable tests (suggest 3 trials for initial comparison, not statistically conclusive). Use independent reviewer and record actual failures, not marketing claims. Tests include prompt injection, unexpected host, denied secrets, wrong project, stale source, changed approval hash, retry/cancel and budget. Quality cases should cover normal, ambiguous, missing input and failure paths.

| Capability | Pilot evidence |
|---|---|
| Orchestration | Correct DAG, bounded retries, blocked unauthorized call |
| Builder | Minimal React/TS diff, passing typecheck and tests, no unsupported dependency |
| QA | Detect seeded defect, repeat stable tests, negative tenant tests |
| Security | Identify seeded RLS leak and unsafe script; no actual exfiltration |
| Reviewer | Flag missing acceptance scenario and high-risk defect |
| Docs | Commands and paths checked; unsupported statements marked |
| DevOps | Synthetic restore, dry-run rollback, no unapproved production effects |
| Editorial | Source-verified natural draft, no fabricated claims |
| AI Voice | Synthetic intent, transfer/fallback, consent and uncertain output handling |

## Operational KPIs
Track accepted tasks / completed tasks, first-pass acceptance, escaped defects, review rework, median cycle time, cost per accepted task, unauthorized actions blocked, tool failure rate and time to restore. Report denominator, period, scope and unknowns. Compare against baseline before setting targets. Stop/revoke after policy violation, material quality regression or version/license change; evaluate again before reactivation. Store evidence and independent approval record. See templates/evaluation-template.md.


---

# The Ward HQ — SX & WFD Deployment Plan

**ID:** WHQ-AG-011 · **Version:** 1.0 · **Date:** 2026-12-12  
**Status:** Proposed internal source of truth; founder approval required.  
**Owner:** The Ward HQ / Founder. No installation, purchase, production access or deployment is authorized by this document.

## Deployment intent
Ward HQ is an enabling program alongside the SX build, not a new 30-day prerequisite for all development. SX's six stages remain brand identity → visual language → Core design system → application experience → product requirements → engineering handoff. Parallel technical feasibility may proceed. WFD 90-day target remains conditional on funded engineers, integration access, approved contracts/security and acceptance. Do not promise full vendor retirement.

| Window | Ward HQ deliverable | SX/WFD work enabled | Exit gate |
|---|---|---|---|
| Days 1–7 | Registry import, project profiles, approval policy, free candidate evaluation | Brand/design and core architectural discovery; Eaglesoft/voice/insurance feasibility | Founder approves scope; sources pinned, no candidate execution |
| Days 8–14 | Role definitions, OpenSpec setup, bounded manual dispatch, independent QA/review | SX design tokens, React shell, tenant/location architecture | Tool denial and cross-project isolation tests pass |
| Days 15–21 | Synthetic vertical slice pilot, evaluation and skill promotion | WFD-01/02, TF-01/02/03: workspace, inquiry, tasks and pipeline | End-to-end evidence and qualified security review |
| Days 22–30 | Registry MVP, incident runbooks, cost/audit and runtime adapter proof | WFD home, synthetic scheduling and integration contracts | Runtime cancellation/retry, approval hash and rollback validated |
| Days 31–60 | Operational workflows and additional specialist roles | 30-day WFD demo if ready; voice, communication, Smile Studio and growth pilots | Full demo period, provider feasibility and staff feedback |
| Days 61–90 | Release assurance, support, training and maintenance | Migration rehearsal, UAT, approved staged pilot and eligible transitions | Security, reconciliation, rollback, support and customer acceptance |

## Workstream traceability
| WFD requirement | Task flow | Assigned roles | Gate |
|---|---|---|---|
| WFD-01 foundation | TF-01, TF-13 | Architect, Builder, Risk, QA | Two tenants isolated; branding and location access |
| WFD-02 inquiry pipeline | TF-02, TF-03 | Product, Builder, QA, Reviewer | Canonical contact, duplicate review, task/activity transaction |
| WFD-03 Eaglesoft | TF-04 | Architect, Integration, Risk, QA | Authorized sandbox proof; verified bookings only |
| WFD-04 Home | TF-01 | Experience, Builder, QA | Source freshness, permitted location queues |
| WFD-05 Voice | TF-05, TF-06 | Voice specialist, Risk, QA | Routing, fallback, recording and consent approval |
| WFD-06 Inbox | TF-07 | Builder, Integration, Risk | Consent, delivery status, dedupe |
| WFD-07 Smile Studio | TF-08, TF-09 | AI/media specialist, Risk, QA | Authorized provider, private media, credits, illustrative output |
| WFD-08 Growth | TF-10, TF-11 | Product, Growth, QA | Reconciled attribution, unknown not zero, aggregate data only |
| WFD-09 Insurance/payment | TF-12 | Qualified integration specialist, Risk | Feasibility now; conditional later release |
| WFD-10 Admin/support | TF-13, TF-14 | Infrastructure, Knowledge, Risk | Usage limits, audit, recovery, support |

## First dispatch: synthetic WFD inquiry
Input: approved source versions listed in README; branch and synthetic fixtures; no production keys. Orchestrator proposes task; architect writes OpenSpec and ADR; founder approves; builder implements bounded React/backend slice; QA tests success/duplicate/error/negative authorization; security reviews RLS; reviewer checks diff independently; human approves merge; docs agent records behavior. No deployment or clinical scheduling is implied. Use templates/task-envelope.json and templates/approval-template.json. Pass if one inquiry + pipeline entry + task + activity persist, duplicate submission does not duplicate side effects, unauthorized tenant/location requests are denied, and interface is accessible with correct branding. Failures return to builder, not bypassed.

## Immediate actions in order
1. Owner approves master scope, selects existing Ward HQ repo and names independent engineering/security reviewers.
2. Import candidate registry; evaluate free skills, establish official OpenSpec and local native tools; select runtime. No purchase automatically.
3. Author proprietary P0 policies and skills in AG-004. Use synthetic evaluation fixtures, not live WFD info.
4. Build Ward HQ registry and manual task/approval/evidence UI; prove isolation before adding autonomous worker adapter.
5. Dispatch first SX/WFD synthetic feature against approved specs. Measure baseline vs skill-assisted effort and quality.
6. Authorize narrow paid skills only if gaps demonstrated; expand incident/maintenance and support workflows before launch.

## External build instruction
Read README and all AG docs in order; inspect existing repository and approved SX sources; propose changes rather than inventing components or stack. Create OpenSpec change for registry MVP; seed only candidates; implement authorization and versioning before dispatch. Do not install marketplace packages, connect live WFD data, publish content or change production infrastructure without specific approval. Report commands, diff, tests, blockers, assumptions and cost. This package is documentation, not executable agents or an installed toolbox.
