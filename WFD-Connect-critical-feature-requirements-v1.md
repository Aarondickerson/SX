# WFD Connect — Critical Feature Requirements & MVP Build Plan

**Document:** WFD-PRD-001 | **Version:** 1.0 | **Date:** December 10, 2026 | **Status:** Proposed engineering baseline  
**Product:** WFD Connect (powered internally by SX Dental) | **Audience:** Product, design, engineering, implementation and WFD stakeholders  
**Delivery target:** 90 calendar days from funded kickoff and access readiness; not a guarantee of full vendor retirement.

## 1. Objective and scope

Create one customer-branded front-office operating workspace for Woodlands Family Dental's Creekside, Research Forest and West University locations. Reduce fragmented staff workflows, duplicate communications, missed opportunities and unnecessary software costs. Retain Eaglesoft as clinical and official appointment system of record. The long-term objective is to replace required functionality of Dental Intelligence, BiteBot and Mango, not to replace dental charting or build an entire clinical PMS.

WFD is the founding reference implementation of SX Dental. Build shared capabilities in SX Core, configure WFD through workspace and industry metadata, and isolate dental-specific adapters and workflows. No mandatory SX attribution in the customer experience; required legal and privacy disclosures still apply.

Discovery indicates disconnected systems, delayed support, shared SmileGen history, manual media transfer and incomplete conversion tracking. WFD reports Eaglesoft 24.20 and approximately 12–16 distinct users; confirm version, access, location permissions and headcount. These are discovery inputs, not verified production configuration.

### Priority convention

- **P0:** Must build first; foundational functionality or a feasibility gate that must be resolved early. P0 does not authorize live-data use.
- **P1:** Target for Day 90 production release if dependencies and acceptance tests pass; build parallel workstreams as soon as P0 foundations are stable.
- **P2:** Defer or retain incumbent service until parity is proven; not required to claim initial central workspace launch.
- **GATE:** A release blocker for the affected capability, regardless of priority. An unavailable integration must not block unrelated safe capabilities, but may block the relevant vendor retirement.

## 2. Build order and critical feature inventory

| Rank | Epic | First usable milestone | Priority | Replacement relationship |
|---:|---|---|---|---|
| 1 | Tenant, identity, permissions and WFD shell | Login, location switch, authorized navigation | P0 | Foundation for all |
| 2 | Patients/inquiries, acquisition pipeline, tasks | Persistent inquiry-to-follow-up vertical slice | P0 | DI / BiteBot |
| 3 | Eaglesoft connectivity and schedule | Connector feasibility, read-only sync first | P0 gate / P1 writes | DI |
| 4 | Home and daily work queue | Real task counts, schedule freshness, open inquiries | P0/P1 | DI |
| 5 | Voice and conversation intelligence | Test-number pilot, callbacks, staff-call QA | P0 gate / P1 | Mango / BiteBot |
| 6 | Unified communications | Consent-aware inbox, reminders and deduplication | P1 | DI / BiteBot |
| 7 | AI Smile Studio | Staff image/video workflow, private library and meter | P1 | BiteBot |
| 8 | Growth and reporting | Ad spend and reconciled acquisition funnel | P0 demo / P1 live | BiteBot / DI |
| 9 | Insurance and payment operations | Capability inventory and provider feasibility | P0 discovery / P2 conditional production | DI |
| 10 | Admin, support, usage and release operations | Auditing, quotas, health and migration | P0/P1 | All |

Ranks represent dependency order, not a requirement to finish one epic before starting the next. Start connector, telephony and insurance discovery on Day 1. Do not delay the core vertical slice to build a full generic object builder, advanced AI or custom design components unrelated to WFD.

## 3. Roles and primary navigation

| Role | Primary jobs | Access boundary |
|---|---|---|
| Front office | Daily schedule, new inquiries, messages, callbacks, patient follow-up | Assigned locations and permitted operational fields |
| Office manager | Assign work, review queues, call QA, local reporting and budgets | Authorized location(s); no implicit cross-site access |
| Leadership | Compare practices, review business performance and technology costs | Approved cross-location aggregates and explicit record privileges |
| Clinician / treatment coordinator | Staff Smile Studio, consultation history, authorized chart workflow | Assigned patients and permitted consultation/clinical context |
| Marketing | Campaign review, aggregate reporting, creative requests | No routine PHI access; only separately authorized data |
| Workspace admin | Invite users, manage roles, settings and modules | Administrative permission does not automatically grant clinical access |
| SX support | Integration health and troubleshooting | No standing access to patient data; approved, time-limited and audited access if necessary |

Navigation: Home; Patients (patient directory and inquiries); Schedule; Inbox (SMS/email and Calls tabs); Smile Studio; Growth; Performance; Insurance & Payments (only when available); Settings; Usage & Billing; Support. Apply role/module visibility in UI and enforce permissions server-side. Use one location context across pages; leadership may choose All locations where permitted. Persist user preferences without exposing unauthorized cached data.

## 4. Detailed feature requirements

### WFD-01 — Workspace, security and application shell (P0)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| WFD-01.01 | WFD branding, logo, colors, terminology, app title and favicon from configuration | Configure a second synthetic tenant without changing shared components; neither workspace shows the other's branding or data |
| WFD-01.02 | Auth, MFA for production, invitation and revocation | Unauthorized and revoked users cannot retrieve data; MFA policy and session expiry tested |
| WFD-01.03 | Role and location authorization | Forged workspace/location identifiers, direct URLs and API calls cannot expose unauthorized records |
| WFD-01.04 | Responsive app shell and global location context | Navigation, search, dashboards and lists reflect permitted location; switching clears or scopes cached data |
| WFD-01.05 | Accessible reusable components | Keyboard navigation, focus, labels, contrast, loading/empty/error/read-only states verified |
| WFD-01.06 | Demo isolation | Synthetic tenant and separate credentials; no patient photos, live outbound messaging or production integrations |

**React:** AppShell, WorkspaceProvider, ThemeProvider, LocationSwitcher, PermissionGuard, ModuleNavigation, UserMenu. Use Untitled UI React and semantic tokens; permissions in UI are convenience only, not security enforcement.

**Backend:** workspaces, workspace_branding, locations, memberships, roles, role_permissions, location_access. Enforce tenant scope and membership in API and RLS; composite tenant-aware foreign keys prevent cross-tenant relationships.

### WFD-02 — Patient directory, inquiries and tasks (P0)

Distinguish prospective patient inquiries from verified patient identities. One patient may have multiple inquiries or appointments. Do not create a clinical patient in Eaglesoft simply because a marketing form was submitted. Match and merge only after authorized review.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| WFD-02.01 | Patient/inquiry list with search, filter, sort, pagination and location | Results are server-filtered, authorized and persistent; no cross-location leakage |
| WFD-02.02 | Create and edit inquiry with name, contact method, source, office, service interest, owner and consent status | Required fields validated; duplicates flagged; unknown consent is not opt-in |
| WFD-02.03 | Record detail with identity, notes, tasks, activity, related appointments and sync status | Staff can open a record and see authorized history; edits persist on reload |
| WFD-02.04 | Acquisition pipeline with configurable stages and ownership | Move an inquiry between stages by keyboard or drag-and-drop; stage history includes actor/time |
| WFD-02.05 | Follow-up tasks, deadlines, reassignment and completion | Overdue queue updates correctly; assigned staff can complete permitted tasks |
| WFD-02.06 | Saved views and filter presets | Users can save and reopen views; shared views never bypass security filters |
| WFD-02.07 | Duplicate detection, archive and authorized merge | Potential matches require review; merge preserves provenance/history; archived entries excluded by default |
| WFD-02.08 | Lead source and outcome provenance | Staff can distinguish reported, verified and unknown source/outcome; all manual changes audited |

**Suggested pipeline:** New inquiry → Attempted contact → Contacted → Consultation booked → Attended → Treatment decision → Closed. Add explicit closed-lost, declined, canceled/no-show outcomes as appropriate; confirm terminology with WFD. Booked/attended states are reconciled to source evidence rather than automatically inferred from a staff note. Do not expose clinical detail in marketing views.

**React:** RecordTable, RecordToolbar, FilterBuilder, RecordDrawer, RecordDetail, ActivityTimeline, Notes, TaskList, PipelineBoard, StageSelect, SavedViewMenu. Shared metadata-driven components from SX; TanStack Table for display behavior, TanStack Query for server state.

**Backend:** contacts, inquiries/opportunities, pipelines, stages, entries, stage_history, tasks, notes, activities, consent_events, external_record_mappings. Store typed core fields; validated JSONB only for approved extensions.

**First end-to-end acceptance scenario:** A Creekside employee signs in, creates a synthetic website inquiry, assigns a callback, moves it to Contacted, completes the task, reopens the profile and verifies its persistent activity history. A user without Creekside access cannot retrieve it by guessing its ID.

### WFD-03 — Eaglesoft connectivity and scheduling (P0 feasibility; P1 production)

This is the most consequential integration dependency. Validate an authorized connector and exact Eaglesoft 24.20 environment before promising writeback. Do not use undocumented direct database writes.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| WFD-03.01 | Integration discovery: topology, supported versions, location mapping, capabilities, pricing, security and access | Written capability matrix and sandbox/test environment approved; unsupported operations documented |
| WFD-03.02 | Authorized read-only patient and appointment sync | Sample records reconcile to Eaglesoft IDs, timestamps and location; repeat sync creates no duplicates |
| WFD-03.03 | Schedule day/week view with office/provider filters and freshness | Stale/offline status visible; users cannot mistake cached availability for live availability |
| WFD-03.04 | Appointment creation, reschedule, cancellation (each separately gated) | Revalidate availability and identity; display success only after authoritative confirmation; race/duplicate/failure tests pass |
| WFD-03.05 | Sync health and reconciliation queue | Pending, failed, confirmed and stale states visible; retry preserves idempotency; exceptions assigned to staff |
| WFD-03.06 | Appointment confirmations, recall and visit outcomes | Use validated PMS events/fields; unknown values remain unknown; recall rules approved |
| WFD-03.07 | Chart handoff for approved media | Authorized export works; automatic file/video transfer only when connector capability verified |

**React:** ScheduleCalendar, AppointmentDrawer, ProviderFilter, SyncStatus, ReconciliationQueue. **Backend:** appointment read model, connector adapters, external mappings, webhook/event inbox, outbox, sync_jobs and sync_errors. Store minimum necessary patient data. A pending booking is not a confirmed appointment. In outage mode, create a callback/request only; staff reconcile in Eaglesoft.

### WFD-04 — Home and daily operational dashboard (P0/P1)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| WFD-04.01 | Morning summary with today's schedule, new inquiries, follow-ups, unconfirmed visits and callbacks | Counts match authorized source records and show data timestamp; unavailable metrics show unavailable, not zero |
| WFD-04.02 | Prioritized work queue | Each item links to an authorized record/action; completion updates queue and history |
| WFD-04.03 | Office-specific and leadership views | Cross-location totals only for authorized users; local view filters correctly |
| WFD-04.04 | Integration health and exception alerts | Visible actionable alerts for stale sync, failed communications and callbacks; no sensitive content in generic alerts |

Start with operational cards, task list, schedule preview and exceptions, not a large generic analytics dashboard. Cards must use shared selectors/API queries, not hardcoded demo totals. Label synthetic demo content.

### WFD-05 — Voice, AI receptionist and conversation intelligence (P0 feasibility; P1 pilot/release)

Goal: replace required Mango phone/QA and BiteBot answering capabilities through compatible business telephony and a WFD-branded workflow. Carrier choice is not equivalent to a complete phone system. Evaluate compatible AT&T/Verizon or programmable services without selecting an unverified provider.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| WFD-05.01 | Inventory numbers, extensions, hardware, ring groups, fax, E911, porting, outages and current call volume | Approved routing diagram, carrier/API and recording capability evidence, backup plan and actual cost estimate |
| WFD-05.02 | Staff-first inbound routing with overflow/after-hours AI | Test number routes by office/hours, supports transfer and fallback; no change to main lines until approved |
| WFD-05.03 | AI approved FAQs, callback capture and handoff | Script tests pass for hours, services, transfers, uncertainty and urgent escalation; no diagnosis or invented availability |
| WFD-05.04 | Appointment requests and optional booking | Callback/request initially; live booking only after WFD-03.04 and identity/permission tests pass |
| WFD-05.05 | Authorized inbound/outbound staff and AI call history | Required call types captured with timestamps, office, disposition and permitted recording; gaps surfaced |
| WFD-05.06 | Recordings, transcripts and summaries | Approved recording/AI disclosures and retention; access-restricted playback; summaries labeled AI-generated and reviewable |
| WFD-05.07 | Manager QA and missed-call opportunity queue | Human-reviewed scorecard, follow-up assignment, correction and audit; not an automatic staff disciplinary decision |
| WFD-05.08 | Usage, outages and cost controls | Meter actual minutes, show failures, prevent unbounded spend where feasible; preserve human/emergency fallback |

**Call workflow:** incoming call → business phone system → staff ring group → approved overflow AI → transfer or callback → authorized recording/transcript → summary and task → manager review. Main number porting requires separate cutover approval. Basic forwarding is insufficient for Mango retirement if staff-call QA is required.

**React:** CallsTable, CallDetail, RecordingPlayer, TranscriptPanel, QAScorecard, CallbackQueue, RoutingSettings. **Backend:** voice provider adapter, call_records, call_events, recording metadata, transcripts, call_reviews, tasks and usage_events. Verify provider agreements, consent rules across callers, recording rights and eligible services before live use.

### WFD-06 — Unified inbox and communications (P1)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| WFD-06.01 | SMS/email conversation list and authorized record history | Messages show channel, office, direction, timestamp and delivery state |
| WFD-06.02 | Staff replies and approved templates | Server checks role, channel, consent and suppression before sending; failed sends visible |
| WFD-06.03 | Transactional reminders and confirmations | Trigger only from validated appointment events; replay does not send duplicates |
| WFD-06.04 | Marketing consent and bulk campaigns | Separate marketing authorization; opt-out/suppression enforced at execution, not just UI |
| WFD-06.05 | Routing, assignment and conversation resolution | Staff can own, transfer and close authorized threads with audit history |
| WFD-06.06 | Legacy automation transition | Inventory existing DI/BiteBot sends; disable conflicting flows only after controlled cutover; rollback documented |

**React:** InboxLayout, ConversationList, MessageThread, Composer, ConsentIndicator, TemplatePicker, ReminderSettings. **Backend:** conversations, messages, delivery_events, templates, consent_events, suppression, automation jobs. Validate provider registration and legal/privacy requirements; never send real messages from demo tenant.

### WFD-07 — AI Smile Studio (P1; differentiated product capability)

Preserve staff-led consultation, public lead generation, still images, video and reuse of prior media. Validate actual engine capabilities before advertising controls. Third-party engine names other than BiteBot remain internal in client-facing materials except required disclosures.

| ID | Requirement | Acceptance criteria |
|---|---|---|
| WFD-07.01 | Staff-led upload with permission and patient/consultation association | Only authorized staff can upload/access; original saved privately with consent evidence |
| WFD-07.02 | Image generation and supported whitening/shade/regeneration | Job shows queued/running/succeeded/failed; result linked to original; unsupported controls hidden |
| WFD-07.03 | Before/after comparison and version history | Staff can compare, revisit and restore versions without paying for a new generation |
| WFD-07.04 | Video generation from approved prior result | Supported video output verified; failed/retried jobs accounted for; no claim of unsupported chart video import |
| WFD-07.05 | Location-filtered private media library | Search by authorized patient/session; direct asset URL access tested; signed URLs expire |
| WFD-07.06 | Authorized download/chart export | Export event audited; automatic chart integration gated by WFD-03.07 |
| WFD-07.07 | Staff/public usage limits and credit ledger | Reserve before submit atomically, settle actual cost, release unused reservation; concurrency and duplicate callback tests pass |
| WFD-07.08 | Public website experience | Separate consent, quotas, abuse prevention, location routing and consultation request; production release only after privacy/security approval |

**Scope:** image, video, supported edits and media reuse are target parity; individual-tooth controls, clinical measurements and reference smile library are P2 pending capability and authorization. Generated previews are illustrative, never guaranteed outcomes or clinical advice. Public and staff quotas separate; alerts at proposed 70/90/100%; pause chargeable requests at hard limit. Do not promise upstream spend cap unless vendor metering supports it; reserve buffer and reconcile bills.

**React:** SmileStudio, UploadConsent, GenerationSettings, CompareSlider, VersionHistory, VideoPreview, MediaLibrary, CreditMeter. **Backend:** media_assets, consultation_sessions, generation_jobs, versions, consent_events, usage_reservations, usage_events, provider adapter. Private storage, lifecycle policy, access logs, and no patient images in unapproved tools.

### WFD-08 — Growth and practice reporting (P0 aggregate/demo; P1 live)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| WFD-08.01 | Read-only Google/Meta spending reports with date/location filters | Totals reconcile to approved account reports; period and attribution limits visible |
| WFD-08.02 | Inquiry → qualified → booked → attended → accepted treatment funnel | Each stage defined; source evidence retained; unknown and untracked shown separately |
| WFD-08.03 | Acquisition cost metrics | Denominators and date/attribution model displayed; missing denominator returns unavailable |
| WFD-08.04 | Campaign requests and creative approvals | Staff can submit requests; The Ward tracks status; no automatic ad-spend changes |
| WFD-08.05 | Practice performance | Authorized production, collections and recalls reconciled to PMS reports where supported; advanced analytics gated |
| WFD-08.06 | Call and technology cost dashboard | Meter/finance data labeled actual, reported, or estimate; compare locations only where authorized |

Earlier discovery baseline: $3,015 latest 30-day ad spend and 237 created contacts, with zero recorded bookings in BiteBot. This does not prove zero actual bookings or that all contacts came from ads. Do not report $12.72 as verified paid CPL. Never upload PHI/sensitive patient attributes to ad platforms or pixels without appropriate authorization and review. Marketing access defaults to aggregate reporting.

**React:** GrowthDashboard, DateRangeFilter, FunnelChart, MetricCard, AttributionStatus, CampaignRequest, PerformanceDashboard. **Backend:** aggregate metric snapshots, campaign mappings, attribution events, reporting jobs, access-controlled exports.

### WFD-09 — Insurance, payments and DI parity (P0 discovery; P2 conditional production)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| WFD-09.01 | Inventory actual Dental Intelligence insurance, terminals, financial reports and any claims workflows | WFD signs required feature matrix and confirms contract/fees |
| WFD-09.02 | Eligibility/benefits integration | Approved payer coverage, identity match, response freshness, batch and exception workflows validated |
| WFD-09.03 | Payment processing and hardware | Approved terminal/provider, transaction confirmation, posting, reversals/refunds and reconciliation tested; no raw card storage |
| WFD-09.04 | Claims/attachments/remittance if actually required | Scope and supported workflows validated separately; retain incumbent if parity missing |
| WFD-09.05 | Financial reporting | Reconcile representative production/collections/ledger results to authoritative sources; discrepancies documented |

No independent clinical ledger or payment processor in MVP. Do not conflate insurance details from PMS with real-time eligibility or claims connectivity. Release these functions by Day 90 only if all acceptance gates pass; otherwise keep the incumbent function temporarily. Full DI retirement is not an MVP completion requirement.

### WFD-10 — Administration, usage, support and operational readiness (P0/P1)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| WFD-10.01 | Workspace roles, location settings and module toggles | Changes audited and permissions immediately enforced |
| WFD-10.02 | Integration registry and health | Staff see status; secrets server-side; credential rotation and revocation tested |
| WFD-10.03 | Usage and budget visibility | Authorized admins see measured usage, reservations, alerts and limits; no silent auto-top-up |
| WFD-10.04 | Support requests and escalation | Staff can report problems with non-sensitive context; status and owner visible |
| WFD-10.05 | Audit, retention, export and recovery | Audit cannot be altered by ordinary users; restore test and authorized export completed |
| WFD-10.06 | Migration and training | Sample import reconciled; rollback rehearsed; staff walkthrough and acceptance sign-off documented |

## 5. Architecture and implementation requirements

Use React + TypeScript + Vite; Untitled UI React / React Aria / Tailwind for the design system; React Router, TanStack Query, TanStack Table, Zod; dnd-kit where appropriate; Recharts for analytics. Proposed PostgreSQL/Supabase backend with approved healthcare configuration. Verify licensing, dependency compatibility and healthcare service eligibility before adopting. Attio is a public functional reference, not a runtime dependency.

```mermaid
flowchart TD
  A[WFD-branded React workspace] --> B[SX API and authorization]
  B --> C[(PostgreSQL and private storage)]
  B --> D[Durable jobs and integration adapters]
  D --> E[Eaglesoft authorized connector]
  D --> F[Business phone and AI voice]
  D --> G[SMS and email]
  D --> H[Smile simulation engine]
  D --> I[Approved reporting and financial services]
```

Use modular monolith first, separate workers for durable jobs. Shared packages for UI, CRM, scheduling, permissions, communications, automation, intelligence, analytics, media and billing; dental extension owns PMS adapter, dental terminology, Smile Studio, insurance and practice metrics. WFD configuration contains branding, roles, locations, fields, workflows and module flags, not a fork of SX.

### Source-of-truth matrix

| Data | Authority | SX behavior |
|---|---|---|
| Patient clinical identity/chart/treatment | Eaglesoft | Minimum authorized read model; approved writeback only |
| Appointment schedule | Eaglesoft | Confirm against source; pending/error state if not confirmed |
| Inquiries, tasks, acquisition process | SX | Canonical operational history |
| Call events/recordings | Approved telephone provider + SX | Preserve provider IDs and authorized history |
| Messages/delivery | SX + approved messaging provider | Reconcile provider delivery events |
| Consultation media | Approved SX private storage | Consent, versioning, retention and chart export |
| Ad spend | Advertising platforms | Read-only aggregate reporting |
| Eligibility response / payment | Approved specialized provider | Reference ID, status, reconciliation; no raw card data |

### API contracts (proposed)

- `GET /workspaces/:id/records?object=&location=&cursor=`; `POST /inquiries`; `PATCH /inquiries/:id`; `POST /pipeline-entries/:id/transitions`; `POST /tasks`; `GET /records/:id/activity`.
- `GET /appointments?location=&from=&to=`; `POST /appointment-requests`; `GET /sync-jobs/:id`; `POST /sync-jobs/:id/retry`.
- `GET /conversations`; `POST /conversations/:id/messages`; `GET /calls`; `POST /calls/:id/reviews`.
- `POST /smile/jobs`; `GET /smile/jobs/:id`; `GET /media`; `GET /usage`; `GET /reports/acquisition`.

Paths are illustrative, not implemented. Derive authorization from authenticated identity, never trust submitted tenant IDs. Validate inputs server-side, use cursor pagination, consistent error codes, correlation IDs and idempotency keys for mutations. Use outbox/event inbox and transactional state changes; verify webhook signatures, deduplicate retries, reconcile out-of-order events and handle provider limits. Do not log PHI in analytics or general exception monitoring.

## 6. 90-day roadmap and release gates

| Days | Critical work | Exit criteria |
|---|---|---|
| 1–14 | Brand tokens, app shell, auth, tenancy; parallel PMS/voice/Smile/insurance discovery | Technical lead approves scope, resourcing, provider capability and security plan; blocked integrations explicitly recorded |
| 15–30 | Patient/inquiry vertical slice, tasks, pipeline, Home; synthetic WFD three-location environment; read-only integration proof where access available | End-to-end persistent workflow and authorization tests pass; demo usable |
| 31–60 | Complimentary 30-day experience concurrent with build; scheduling read model/write pilot, voice test number, inbox, Smile Studio image/video/meter, growth reporting | Staff review completed; each integration has sandbox evidence or explicit deferral; no live data without approval |
| 61–75 | Integration hardening, reconciliation, approved pilot at selected office, data migration rehearsal, QA and training | Pilot acceptance, failure/rollback tests and privacy/security review pass for enabled features |
| 76–90 | Controlled rollout to approved offices; support, monitoring and leadership review; vendor transition decisions | Signed feature-level acceptance, operational ownership and rollback readiness; retain any incumbent whose required parity is not proven |

The complimentary initial TCI discovery and 30-day demonstration commitments remain as previously proposed. The Ward's proposed paid consulting and separately scoped engineering can run during development subject to agreement; do not imply that consulting fees fund all engineering. Start the demo only when usable; if late, do not shorten the promised evaluation window to hide slippage. Confirm pilot office with WFD (Creekside is a candidate, not an approved choice).

## 7. Vendor retirement matrix

| Vendor | Required parity evidence before retirement | Decision |
|---|---|---|
| Mango | Numbers/desk phones, routing/transfers, emergency/fax if needed, staff and AI call capture, QA, continuity, actual cost and port plan | Keep until approved test and cutover; verify January renewal/notice by site |
| BiteBot | Required image/video/edits, library/export, lead routing, marketing ownership, communications and answering where used; archive existing media lawfully | Paid term reported through May 19, 2027; validate contract and transition timing |
| Dental Intelligence | Patient/front-office workflows, reminders, schedule, required reports, insurance and terminal/payment parity, reconciled data and fees | Confirm February milestone/notice; retain incomplete functions |
| Eaglesoft | Not a retirement target | Retain clinical and schedule authority |

Identify contract obligations and negotiate flexible terms early; do not assume partial cancellation or refunds. No switch solely to meet a calendar date. Full retirement requires leadership sign-off and separately tested functional equivalence.

## 8. Production security, accessibility and reliability gates

- Healthcare data: executed appropriate BAAs with all applicable providers/subprocessors; approved service configuration, access and data flow inventory, risk assessment and incident plan. Vendor selection does not automatically establish compliance.
- Authorization: automated negative tests for cross-tenant, cross-location, role escalation, direct asset URLs, forged webhooks and unauthorized exports. Separate internal SX Control and Ward HQ from patient data; share approved aggregate metadata only.
- Communications and AI: consent/disclosure, channel restrictions, human escalation, no diagnosis, output verification, data minimization, retention and approved provider terms. No PHI in general marketing/telemetry, source repositories or demo datasets.
- Operational reliability: backed-up database and private media, tested restore, agreed recovery objectives, retries, idempotency, integration health, outage procedures, human fallback and rollback. Never show an unconfirmed appointment or payment as successful.
- UX: keyboard and screen reader support, accessible theme contrast, touch targets, loading, empty, error, permission-denied, offline/stale states. Do not cache PHI in offline PWA storage without separately approved security design.
- Performance proposals (validate against representative volume): core list/page p95 under 2 seconds for normal authorized queries on agreed environment; external services show asynchronous progress and timeout/retry states rather than guaranteeing third-party latency.
- Release: migration reconciliation, staff training, named owner for escalation, privacy/security approval, signed UAT and vendor-specific go/no-go. No live PHI until applicable gates pass.

## 9. Acceptance test suite and definition of done

| Test | Expected result |
|---|---|
| UAT-01 Inquiry lifecycle | Create, assign, stage move, task completion, activity persist after reload |
| UAT-02 Location/tenant isolation | Unauthorized read/write/export and cached query access rejected |
| UAT-03 PMS sync | Duplicate replay harmless; mismatched record queued for review; stale state visible |
| UAT-04 Appointment race/outage | Conflicting booking rejected or reconciled; no false confirmation |
| UAT-05 Voice fallback | Transfer/overflow/urgent script/failure path verified; human alternative available |
| UAT-06 Call QA | Authorized playback/transcript review and task creation; unauthorized access blocked |
| UAT-07 Messaging consent | Opted-out marketing contact suppressed; retry produces no duplicate |
| UAT-08 Smile generation | Image/video versioning, reuse, private storage, failed job and chart export verified |
| UAT-09 Budget race | Concurrent requests cannot overspend local reservation limit; upstream cost reconciliation tested |
| UAT-10 Attribution | Unknown values not counted as verified; totals reconciled for agreed period |
| UAT-11 Recovery | Restore and rollback rehearsed; integration exceptions assigned and resolved |
| UAT-12 Financial parity (if released) | Eligibility/payment/ledger exceptions and posting reconciled with authoritative provider |

Definition of done for each feature: implemented UI and backend; permission checks; persistence; validation; audit events where required; automated unit/integration/end-to-end tests; documented dependencies; loading/error/empty states; accessibility review; stakeholder acceptance. A mockup is not a completed feature. Record result as Not started / Design / Demo / Sandbox validated / Pilot approved / Production accepted / Deferred. Only Production accepted can support a vendor retirement decision.

## 10. Metrics and launch reporting

Establish baseline in discovery, then report after controlled pilot and 30/60/90 days of production use. Metrics: staff time for common tasks, duplicate-message count, callback completion, answer rate, verified booked and attended appointments, cost per attended appointment, Smile Studio adoption/usage/cost, sync exceptions, staff satisfaction, technology expenditure. Define denominators, source, period, owner and data freshness before setting numerical improvement targets. Compare actual costs against the identified $43,194.32 annualized existing vendor baseline ($3,599.53/month); exclude advertising and unquantified expenses unless separately included. No guaranteed savings.

## 11. Immediate engineering backlog and ownership

- [ ] Product/design: approve SX/WFD theme, initial navigation, role matrix, patient/inquiry terminology and workflow.
- [ ] Technical lead: approve tenant isolation, schema, API contracts, environment separation and security plan.
- [ ] Healthcare integration specialist: obtain authorized Eaglesoft connector capability and costs; validate read-only proof.
- [ ] Voice specialist: obtain phone inventory, recording API and port/fallback plan; pilot test number.
- [ ] AI/media engineer: validate image/video/edit capabilities on synthetic/non-patient assets; verify contracts and unit economics.
- [ ] Frontend/backend engineers: deliver WFD-01 and WFD-02 vertical slice before advanced modules.
- [ ] WFD operations: confirm actual insurance/payment/claims use, messaging ownership, roles, renewal notices and pilot site.
- [ ] QA/security: establish synthetic fixtures, negative permission tests, integration failure scenarios and release checklist.
- [ ] The Ward: agree consulting scope, reporting cadence, campaign responsibilities and implementation funding.

### Out of scope for initial build

Full clinical PMS replacement, unrestricted custom-object designer, generalized visual automation editor, native mobile apps, autonomous diagnosis or treatment advice, unverified individual-tooth editing, autonomous ad-spend changes, full multi-industry rollout and unconditional retirement of all three vendors. Advanced features may be accelerated only with capacity, validated requirements and approval.

## 12. Source register and open decisions

Internal planning sources inspected for this specification:

- `SX-master-product-requirements-v1.md`, sections 7, 11–12: WFD feature mapping, acceptance requirements, roadmap and guardrails.
- `SX-attio-react-functional-architecture-v1.md`, sections 4, 10–12: shared CRM architecture, data authority, integration requirements and release gates.
- `WFD-executive-proposal-90-day-figma-build-v2.md`, slides 8–16, 21–25 and internal delivery guidance: parallel delivery, vendor transition and commercial context.
- `WFD-03-smile-studio-comparison.md`, sections 2–6: media workflow, credit caps and feature discovery.

This document synthesizes previously recorded discovery and proposed specifications, not a fresh audit of raw invoices or a new vendor API test. Feature IDs, priority order, API paths, role details, test cases and performance targets are proposed by product planning and require approval. Outstanding decisions: signed requirements, engineering budget/capacity, exact user/location roles, PMS commercial access, telephone provider and hardware, Smile engine and permitted edits, messaging consent rules, insurance/payment scope, patient-media retention, vendor renewals, pilot office and launch acceptance owners.

**Immediate objective:** build the persistent, secure WFD-branded CRM vertical slice, while validating integration feasibility in parallel. Deliver the highest-value usable front-office workspace within 90 days where feasible; retire legacy vendors only when safe and commercially justified.
