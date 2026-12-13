# SX — Development Sequence & Next Iteration
**ID:** SX-14-ITER-002 | **Version:** 1.1 | **Date:** 2026-12-13 | **Status:** Proposed, repository reconciliation required

## 1. Objective and evidence boundary
Continue the existing SX repository, not a greenfield replacement. The six approved planning stages remain in order; a reconciliation gate precedes them and execution/operations gates follow them. Reuse approved work wherever repository evidence supports it. GitHub URL: https://github.com/Aarondickerson/SX.git. Repository contents and HEAD could not be retrieved in this session (git DNS failure; no accessible web contents). Branch, stack, files, tests, deployed state and completed stages are unknown. No repository changes were made. The plan is a conditional baseline, not an audit of code.

## 2. Gate R0 — repository reconciliation (first assignment)
Read-only until the owner authorizes bounded edits. In the actual authorized checkout, record timestamp, default/current branch, commit SHA, working tree changes and existing uncommitted owner work; inspect README/AGENTS instructions, manifests and lockfiles, application routes, components, token/theme files, database migrations/policies, fixtures, API/worker contracts, OpenSpec changes, CI/tests, deployment config and docs. Do not print secrets or patient data. Verify commands from manifests rather than assume tooling. Run supported lint/typecheck/unit/build/E2E in isolated synthetic environment with approved dependencies; record exit codes, skips and failures. Do not run production migrations, destructive scripts, or auto-install unreviewed packages. Compare routes/screens to WFD-PRD-001 and WFD-UX-001. Mark each requirement: verified complete, partial, absent (only after inspection), blocked, or unknown. Cite file paths/line ranges, SHA, test output and screenshot evidence. Record existing design approvals and licenses; presence of a logo does not prove approval. Output `repo-baseline.md`, `requirement-traceability.csv`, `gap-backlog.md`, `architecture-decisions.md`, test evidence and next bounded OpenSpec proposal. Owner reviews baseline before implementation. If repository unavailable, stop code changes and request authorized checkout or ZIP; continue public feasibility research only.

## 3. Complete development sequence
| Stage | Work to complete or verify | Exit evidence | Responsible role |
|---|---|---|---|
| 01 Brand identity | Preserve existing approved SX mark; otherwise original Interlock exploration, lockups, clearance checks | Founder approval and vector exports | Founder / Experience |
| 02 Visual language | Verify palette/type/icon/motion and tenant-neutral semantics | Approved style guide; contrast pairs | Experience |
| 03 Core design system | Audit actual Untitled UI inventory/license; prefer Untitled UI React if compatible with repo; map tokens, components and states | Shared primitives, two customer themes, keyboard/contrast tests | Architect / Builder / QA |
| 04 Application experience | WFD shell, home, patients, pipeline, schedule and inbox; validate primary task flow and mobile behavior | Task-based prototype and screen/state inventory | Product / Experience |
| 05 Product requirements | Reconcile actual features with WFD priorities; define P0/P1 contracts, data ownership and fallback | Signed scope, traceability, dependency decisions | Product / Architect |
| 06 Engineering handoff | Pin spec, ADRs, migration/API contracts, tests, worktree and approved runtime | Independent review and founder scope approval | Architect / Delivery |
| E1 Core implementation | Auth, two-tenant isolation, location permissions, inquiry/task/activity transaction | Persistent synthetic vertical slice passes negative tests | Builder / QA / Security |
| E2 Connected operations | Adapter fixtures, workflow jobs, consent-aware inbox, scheduling states | Idempotency, reconciliation, retry and fallback proof | Integration / QA |
| E3 Intelligence and growth | Voice, Smile Studio, aggregate attribution, meter, approvals | Provider agreement, evaluation and cost evidence | AI / Integration / Risk |
| E4 Pilot and release | Recovery rehearsal, UAT, trained staff, migration, phased rollout | Qualified review and human go/no-go per module | Release / Infrastructure |
| E5 Support and improve | SLOs, incident response, backup restore, feedback, cost controls | Monitoring and support handoff accepted | Infrastructure / Support |

Stages 01–06 are unchanged in meaning. Verify rather than repeat approved deliverables; do not bypass approval. Technical/commercial discovery, threat modeling and integration feasibility can proceed concurrently. E1–E5 make the implementation and operation lifecycle explicit, not additional brand/design stages.

## 4. Next iteration — recommended 10 working days (after repository access and scoped approval)
| Window | Priority | Task | Output / gate |
|---|---|---|---|
| Days 1–2 | P0 | R0 baseline; skill provenance/version/permission evaluation; risk register | Evidence-backed gap list; no production writes |
| Days 2–3 | P0 | Verify stages 01–06, select smallest missing dependency; approve OpenSpec | Scope, ADR, tests, path allowlist, owner signoff |
| Days 3–5 | P0 | Tenant/theme/auth/location boundary, only if absent or partial | WFD + fictional non-healthcare tenant; denied cross-tenant/location requests |
| Days 5–8 | P0 | Inquiry → duplicate review → pipeline entry → assigned task → activity | Persisted transactional workflow; idempotent repeat; accessible errors |
| Days 8–9 | P0 | Independent QA, security, UX, code review and test evidence | Fix critical/high findings; no self-approval |
| Day 10 | P0 | Review, docs, continuity record, next proposal | Human merge decision; synthetic demo; no production deployment |

Parallel feasibility: approved Eaglesoft connector read/write and location mapping; voice all-call coverage and test-number routing; Smile Studio image/video/edits/credits; insurance/payment coverage and contracts; hosting/BAA/retention; WFD renewal windows and vendor costs. Use mock adapters and synthetic fixtures only until provider and privacy approvals. This iteration is an estimate, not a promise; if prior work passes gates, use the time for the next missing P0 slice rather than rebuild. If no approved technical lead, defer regulated architecture decisions and production release.

## 5. First vertical slice and tests
WFD-01/02; WFD-UX TF-01/02/03/13; shared SX Core. Authorized user signs in, chooses permitted office, searches for duplicate, confirms existing match or creates provisional contact, creates inquiry, assigns location/owner, creates pipeline entry and follow-up task, reviews activity and home queue. Canonical contact is not a confirmed clinical patient; clinical identity mapping is separately authorized. Server validates tenant, location, role, input and idempotency; atomic transaction or documented reliable recovery. UI must show loading, empty, denied, validation, conflict, partial failure and success states. Test two tenants, two roles, multiple locations, stale session, unauthorized direct API calls, duplicate submission, concurrent edits, failed transaction, retry, keyboard and focus, responsive layout, persistence after refresh. No outbound messaging or clinical booking in this slice. Evidence: SHA, test commands/results, screenshots with synthetic records, SQL/RLS negative tests, review findings, open issues and rollback notes.

## 6. Next feature queue (dependency order)
| Queue | Requirement / flow | Gate |
|---|---|---|
| P0 | WFD-04 home, TF-01 | Counts from authorized records, unknown/stale not zero |
| P0 discovery / P1 | WFD-03, TF-04 schedule | Authorized connector, read-only first, verified booking acknowledgement, conflict/reconciliation |
| P0 discovery / P1 | WFD-05, TF-05/06 voice | Test number, routing, human handoff, recording/consent, emergency/outage fallback |
| P1 | WFD-06, TF-07 communications | Consent, opt-out, dedupe, delivery status and manual fallback |
| P1 | WFD-07, TF-08/09 Smile Studio | Approved provider, image/video proof, private versioned media and atomic credit reservation |
| P0 demo / P1 | WFD-08, TF-10/11 growth | Reconciled aggregate funnel and attribution; no patient ad exports |
| P0 discovery / P2 release | WFD-09, TF-12 insurance/payment | Verified benefits/payment terminal parity, processor security and reconciliation |
| P0/P1 throughout | WFD-10, TF-13/14 admin/support | Audit, limits, integration health, restore and incident runbooks |

## 7. 90-day program
Clock starts at funded kickoff and approved access/staffing, not skill purchase or this document date. Day 14: provider/architecture/contract feasibility and risks. Day 30: usable branded synthetic CRM demo. Days 31–60: full 30-day experience starts at usable access; parallel approved module pilots. Day 60: trial feedback and per-module go/no-go (replan if trial delayed). Days 61–90: migration rehearsal, training, privacy/security, UAT and approved Creekside pilot before other locations. Keep Eaglesoft clinical and scheduling authority. Retire Mango, BiteBot or Dental Intelligence only after actual required capability parity, contract/export/continuity and leadership approval. No automatic cancellation, no guaranteed all-vendor retirement. Consulting fees may cover agreed services during development; build financing and software subscription remain separate approved arrangements.

## 8. Agent execution contract
Master Orchestrator is proposed dispatcher; Project Management Decision Engine handles sequencing; project-phase-manager tracks gates; Continuity Record records SHA/spec/runs; Token Governor tracks budget; Skill Pack Manager maintains versions. All skills are owned/used per Agensi library snapshot, not necessarily locally installed, validated or entitled for all commercial uses. Load only scoped, inspected versions; never treat skill instructions as authority above project policy. Use native Git/OpenSpec/CI and real runtime adapters; no blanket tool grants. Separate builder and independent reviewer contexts. Use risk classes R0–R3 from WHQ-AG-007; human approvals tied to artifact hash/action/environment/cost/expiry. No PHI in Ward HQ, marketplace tools, general model logs, screenshots or fixtures. Qualified humans approve healthcare, security and production actions. No agent may self-approve protected merge/deployment. See skill routing file.

## 9. Definition of done and reporting
Each assignment returns task ID, baseline and result SHA, spec/ADR version, scoped skill versions, touched files, tests actually executed and results, negative/security tests, UX evidence, cost, blockers, review findings and rollback. Mark unexecuted tests NOT RUN. Archive OpenSpec change only after approval and verified conformance using repository-supported command syntax. Continue with existing code rather than force prescribed folders. Next iteration may only be selected from verified gaps, with no unresolved critical/high security blockers for affected release.
