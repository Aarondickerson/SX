# WFD Connect — User Journeys & Task Flows

**Document:** WFD-UX-001 · **Version:** 1.0 · **Date:** December 10, 2026  
**Status:** Proposed UX specification for stakeholder validation  
**Parent:** `WFD-Connect-critical-feature-requirements-v1.md` (WFD-PRD-001 v1.0)  
**Audience:** Product, design, engineering, QA, implementation and WFD operations

## 1. Purpose and scope

Design a single front-office experience for Woodlands Family Dental (Creekside, Research Forest and West University). Start with the daily employee workflow and inquiry-to-appointment lifecycle; extend into voice, communications, Smile Studio, growth and financial operations. WFD Connect is the customer-facing brand; SX Core supplies reusable components and services. Eaglesoft remains the clinical and official appointment authority. No live patient data in demonstrations. All personas, sample names, proposed journeys and task timings in this document are design hypotheses, not observed usability findings.

P0 = essential foundation or immediate feasibility gate; P1 = conditional Day 90 production target; P2 = later/conditional release. A prototype is not evidence of production readiness. The 90-day program assumes funded parallel engineering and approved integrations. Insurance/payment release and full retirement of existing vendors are not launch guarantees.

## 2. Personas and jobs to be done

| Role | Job to be done | Entry point | Outcome | Boundary |
|---|---|---|---|---|
| Front-office employee | Know what needs attention and respond without switching apps | Home, Patients, Inbox, Schedule | Verified appointment or owned follow-up | Assigned locations and allowed fields |
| Office manager | Keep local work moving and resolve exceptions | Home, Calls, Performance | Accountable queues, reviewed calls, reliable reports | Authorized offices only |
| Clinician / treatment coordinator | Show a patient a possible smile transformation and retain consultation history | Patient profile, Smile Studio | Approved illustrative media and chart handoff | Authorized patients, consent and clinical context |
| Executive leadership | Understand acquisition, costs and operational performance | Performance, Growth, Usage | Evidence-based decision | Cross-location aggregates; explicit record privileges |
| Marketing / The Ward | Improve campaigns and route opportunities | Growth | Approved campaign requests, reconciled aggregate metrics | No routine PHI access |
| Workspace administrator | Configure access and maintain service continuity | Settings, Usage, Support | Controlled configuration and resolved incidents | Admin rights do not imply clinical access |
| SX support | Diagnose technical issues | Internal SX Control | Restored service | No standing patient access; approved time-limited audited access |
| Prospective patient | Ask a question, request a visit or explore a smile preview | Phone or public site | Clear next step and confirmation when verified | Own submitted information only; separate public surface |

## 3. Experience principles

- Work queues before dashboards full of charts; each metric links to an authorized action.
- Keep patient, inquiry, appointment and conversation distinct but connected. An inquiry is not automatically a verified clinical patient.
- One location context; show office labels wherever ambiguity is possible. Preserve user intent on navigation without retaining unauthorized cached data.
- Show source, freshness and confidence for imported information; unknown is not zero. Never represent pending external work as completed.
- Reuse Attio-inspired records, views, pipelines and activity patterns; implement with SX-owned React components based on Untitled UI.
- Human fallback for failed integrations, uncertain AI, urgent requests and denied access. Avoid dead ends.
- White-label branding and accessible keyboard, screen-reader, focus and contrast behavior throughout.

## 4. Information architecture

```mermaid
flowchart TD
  Login --> Home
  Home --> Patients
  Home --> Schedule
  Home --> Inbox
  Patients --> Directory[Patient directory]
  Patients --> Pipeline[Acquisition pipeline]
  Directory --> Detail[Record detail]
  Pipeline --> Detail
  Detail --> Tasks[Notes and tasks]
  Detail --> Schedule
  Detail --> Smile[Smile Studio]
  Inbox --> Messages[SMS and email]
  Inbox --> Calls[Call history and QA]
  Home --> Growth
  Home --> Performance
  Home --> Financial[Insurance and payments - gated]
  Home --> Settings
  Home --> Usage[Usage and billing]
  Home --> Support
```

Navigation is permission- and module-aware. Suggested routes: `/home`, `/patients`, `/patients/:id`, `/inquiries`, `/schedule`, `/inbox`, `/inbox/calls`, `/smile-studio`, `/growth`, `/performance`, `/insurance-payments`, `/settings`, `/usage`, `/support`. Route names are proposed, not final API contracts. Global search returns only authorized records. Patient detail can open in a drawer for quick review or full page for deeper work. Preserve filters on return to list.

## 5. Master service journey — inquiry to ongoing relationship

```mermaid
flowchart LR
  A[Website or phone inquiry] --> B[Capture and validate]
  B --> C{Potential match?}
  C -->|Yes| D[Authorized staff review]
  C -->|No| E[Provisional inquiry]
  D --> F[Link or create inquiry]
  E --> F
  F --> G[Assign office and follow-up]
  G --> H[Contact patient]
  H --> I{Ready to schedule?}
  I -->|No| J[Follow-up or close with reason]
  I -->|Yes| K[Check Eaglesoft availability]
  K --> L{Confirmed by source?}
  L -->|No| M[Request or reconcile]
  L -->|Yes| N[Send permitted confirmation]
  N --> O[Visit outcome from PMS]
  O --> P[Consultation or retention workflow]
  P --> Q[Authorized aggregate reporting]
```

| Journey stage | Patient intent | Staff action | System behavior | Friction / design response | Evidence of success |
|---|---|---|---|---|---|
| Discover | Find relevant dental services | Review campaign and inquiry sources | Capture permitted source metadata | Unclear attribution → mark unknown | Source coverage |
| Inquire | Get an answer quickly | Review new inquiry/call | Route by office; create owned task | Missed calls → callback queue | Time to first contact |
| Qualify | Understand next steps | Verify identity and needs | Duplicate review; consent status | Repeated questions → authorized history | Qualified inquiry count |
| Book | Find a suitable visit | Check and request slot | Revalidate against Eaglesoft | Stale availability → request fallback | Verified booked visits |
| Prepare | Know when and where to arrive | Review confirmations | Consent-aware reminders | Duplicate reminders → one sending owner | Confirmed visits |
| Attend | Receive consultation | Review schedule and authorized history | Reconcile attendance from PMS | Missing outcome → exception queue | Verified attended visits |
| Decide | Understand options | Use approved Smile Studio if appropriate | Save versions and disclose illustrative nature | Manual media transfer → audited export | Consultation completion |
| Retain | Continue care when needed | Review approved recall/follow-up | Create tasks and permitted messages | Disconnected history → record timeline | Recall/follow-up completion |

Emotional journey hypothesis: uncertainty at inquiry, reassurance after response, confidence after verified booking, clarity during consultation. Validate these assumptions with WFD staff and patient research; do not report them as measured sentiment.

## 6. Role-based user journeys

### J01 — Front-office daily operations (P0, WFD-01/02/04)

| Stage | User action | Touchpoint | System response | Design opportunity |
|---|---|---|---|---|
| Start shift | Sign in and select office | Login / location switcher | Authorized context loads | Remember last permitted office |
| Orient | Review morning summary | Home | Today's schedule, open inquiries, callbacks, overdue tasks, freshness | Prioritize by urgency and due time |
| Triage | Open highest-priority item | Work queue | Record drawer with context | No repeated search |
| Resolve | Call, assign, note or schedule | Patient / Inbox / Schedule | Persist activity and outcome | Clear next best permitted action |
| Monitor | Return to work queue | Home | Recalculated counts | Distinguish resolved vs pending external work |
| End shift | Review remaining work | Home / Tasks | Outstanding owners and deadlines | Explicit handoff, no silent loss |

### J02 — Office manager (P0/P1, WFD-04/05/10)

Review office summary → identify overdue tasks and sync failures → assign ownership → review authorized call/transcript → correct AI summary or create coaching/follow-up task → check resolution → review local performance. Expected outcome: each exception has an owner and status. AI QA is advisory, not automatic disciplinary scoring.

### J03 — Treatment coordinator (P1, WFD-07)

Open authorized patient → confirm consultation consent → upload private original → choose supported transformation → compare and discuss illustrative result → optionally generate video → save session/version → authorized chart export → return to record. Expected outcome: reusable media without repeated charges for viewing existing results. No unsupported clinical claims.

### J04 — Leadership (P1, WFD-08/10)

Select authorized locations and date range → review verified acquisition, production/collections where available, technology usage and costs → drill into authorized aggregate breakdown → identify exception or improvement → request action from manager/The Ward → review status next reporting cycle. Metrics must carry provenance, coverage and denominator. No routine clinical record exposure.

### J05 — Marketing / The Ward (P0 aggregate demo/P1 live, WFD-08)

Open Growth → compare approved ad spend and funnel outcomes → identify attribution gaps → submit campaign/creative request → obtain approval → update external campaign through authorized account workflow → log outcome → review later report. Never assume all contacts originated from paid ads; no automatic ad spend changes or PHI in ad platforms.

### J06 — Workspace admin (P0/P1, WFD-01/10)

Invite employee → select role and locations → employee accepts and completes MFA → test access → monitor integration health and usage → adjust authorized limits or assign incident → revoke access on departure. All changes audited; clinical access remains separately authorized.

### J07 — Prospective patient (P1, WFD-05/07)

Call office or open public Smile Studio → receive approved disclosure/consent request as applicable → ask FAQ or submit permitted input → staff/AI routes inquiry to correct office → receive clear callback or confirmed booking state. On decline, uncertainty, urgent issue or system failure, offer human route. No diagnosis, guaranteed treatment results or unverified appointment confirmation.

## 7. Detailed task flows

Each flow lists entry, preconditions, primary path, exceptions and exit. Screen IDs in section 8 are proposed design artifacts. Flow IDs trace to WFD-PRD-001 requirements and UAT cases. Diagrams are Mermaid and render in compatible Markdown viewers.

### TF01 — Sign in, select location and start shift (P0)

**Actor:** Front office / manager. **Requirements:** WFD-01.02–.06, WFD-04.01–.04; UAT-02. **Screens:** S01–S03.

1. Open WFD-branded login; authenticate and complete required MFA.
2. Resolve active workspace, roles and allowed offices on server.
3. Select permitted location (or restore last permitted selection); All locations only if allowed.
4. Load Home cards, work queue and freshness; select next actionable item.
5. When switching offices, cancel/clear old queries and reload authorized context.

```mermaid
flowchart TD
  A[Sign in] --> B{Authentication and MFA valid?}
  B -->|No| C[Retry or account recovery]
  B -->|Yes| D{Membership active?}
  D -->|No| E[Access denied - contact admin]
  D -->|Yes| F[Choose permitted location]
  F --> G[Load authorized Home]
  G --> H{Source current?}
  H -->|Yes| I[Open priority task]
  H -->|No| J[Show stale or unavailable data and exception]
```

**Exit:** Authorized task context visible. **Exceptions:** revoked session, no locations, stale integration, network failure. Never show another tenant's cached data. **Acceptance:** direct URL and forged location requests fail; counts link to permitted records.

### TF02 — Create inquiry and assign follow-up (P0; first vertical slice)

**Actor:** Front office. **Requirements:** WFD-02.01–.08; UAT-01/02. **Screens:** S03–S08.

1. Patients → New inquiry (or open inbound lead). Enter name, contact method, source, office, service interest, owner, consent status.
2. Validate fields; normalize contact details; search for possible matches within authorized scope.
3. If match, staff review and link to existing record or justify new provisional entry; do not auto-merge.
4. Save inquiry and pipeline entry with New inquiry stage; create follow-up task, owner, deadline.
5. Show persistent record detail and audit/activity event; return to queue or pipeline.

```mermaid
flowchart TD
  A[New inquiry] --> B[Enter required fields]
  B --> C{Valid?}
  C -->|No| D[Inline errors - retain input] --> B
  C -->|Yes| E{Possible duplicate?}
  E -->|Yes| F[Review permitted matches]
  F --> G[Link or create provisional record]
  E -->|No| G
  G --> H[Save inquiry and stage]
  H --> I[Assign callback and due date]
  I --> J[Open record and verify activity]
```

**Exit:** Inquiry, task and stage persist. **Exceptions:** unknown consent defaults not opted in; save failure retains permitted input; duplicate submission idempotent; restricted matches do not leak identity. **Acceptance:** create synthetic Creekside inquiry, assign task, reopen after reload; unauthorized office cannot read it.

### TF03 — Manage pipeline and complete follow-up (P0)

**Actor:** Front office / manager. **Requirements:** WFD-02.03–.08; UAT-01. **Screens:** S06–S08.

1. Open acquisition pipeline or saved follow-up view; filter by office, owner, stage and due date.
2. Open inquiry and review relevant activity and consent.
3. Contact patient via approved channel; log outcome (attempted, contacted, no response, declined).
4. Move stage via keyboard-accessible selector or drag-and-drop; require reason where configured.
5. Complete task or set next due date; assign another employee if authorized.
6. For booking, enter TF04; never manually assert verified booking/attendance without source evidence.

```mermaid
flowchart LR
  A[New inquiry] --> B[Attempted contact]
  B --> C{Reached?}
  C -->|No| D[Schedule next task or close with reason]
  D --> B
  C -->|Yes| E[Contacted]
  E --> F{Wants visit?}
  F -->|No| G[Follow-up or closed]
  F -->|Yes| H[Booking flow]
  H --> I[Consultation booked - verified]
  I --> J[Attended - verified]
  J --> K[Treatment decision]
  K --> L[Closed]
```

**Exceptions:** concurrent stage update prompts reload/review; no-show, canceled and declined tracked separately; task failure visible. **Exit:** stage history records actor/time, task updates Home. **Acceptance:** keyboard and pointer flows equivalent; stage changes persist; history survives reassignment.

### TF04 — Book, reschedule or cancel an appointment (P0 feasibility/P1 writes)

**Actor:** Front office. **Requirements:** WFD-03.01–.06; UAT-03/04. **Screens:** S06, S09–S11.

1. Open Schedule or patient detail; verify patient identity and selected office.
2. Select provider/service/duration using approved scheduling rules; check authoritative availability and timestamp.
3. Choose slot; review details; submit request with idempotency key.
4. Backend rechecks permissions, identity and availability and submits to authorized Eaglesoft connector.
5. Show pending while awaiting result; confirmed only on authoritative response. Reconcile ambiguous responses before retry.
6. Update appointment read model and linked inquiry; queue permitted confirmation exactly once.
7. Reschedule/cancel follow separate validated operations with confirmation and audit; preserve history.

```mermaid
flowchart TD
  A[Select verified patient and office] --> B{Connector available and fresh?}
  B -->|No| C[Create callback or manual request]
  B -->|Yes| D[Check availability]
  D --> E[Select and review slot]
  E --> F[Submit booking request]
  F --> G{Authoritative result}
  G -->|Confirmed| H[Show confirmed appointment]
  H --> I[Update pipeline and queue permitted reminder]
  G -->|Conflict| J[Refresh slots] --> D
  G -->|Pending or unknown| K[Reconciliation queue]
  K --> L[Verify source before retry]
  L --> G
  G -->|Rejected| M[Explain failure and offer staff fallback]
```

**Exit:** Confirmed appointment ID or clearly owned pending request. **Acceptance:** duplicate replay, slot conflict, stale sync and outage never create false confirmation; unsupported write operations hidden or read-only.

### TF05 — AI receptionist and callback routing (P0 feasibility/P1)

**Actor:** Caller, receptionist, AI service. **Requirements:** WFD-05.01–.05/.08; UAT-05. **Screens:** S12–S14 (staff); phone interaction external.

```mermaid
flowchart TD
  A[Incoming call] --> B[Business phone routing by office and hours]
  B --> C{Staff available?}
  C -->|Yes| D[Staff answers]
  C -->|No| E[Approved AI overflow or after-hours]
  E --> F[Applicable disclosure and approved intent handling]
  F --> G{Urgent or uncertain?}
  G -->|Yes| H[Approved urgent escalation or human fallback]
  G -->|No| I{Request type}
  I -->|FAQ| J[Approved answer]
  I -->|Transfer| K[Transfer to staff]
  I -->|Appointment| L[Capture request - booking only if authorized]
  K --> M{Transfer succeeds?}
  M -->|No| N[Create callback]
  M -->|Yes| D
  L --> N
  D --> O[Authorized call event]
  J --> O
  N --> O
  H --> O
  O --> P[Assign follow-up and review as appropriate]
```

**Primary sequence:** route existing office number to staff first; AI answers overflow/after-hours; approved script handles FAQs and callback requests; verify identity before any authorized patient-specific action; staff handoff preserves minimal permitted context. **Exceptions:** carrier outage uses approved fallback; recording/AI consent handled according to policy; urgent concerns follow WFD-approved escalation, not diagnosis. No live number port until tested. **Exit:** answered/resolved, transferred or callback owned. **Acceptance:** test number routing, failed transfer, emergency script, after-hours and outage paths pass.

### TF06 — Review call and resolve missed opportunity (P1)

**Actor:** Office manager / front office. **Requirements:** WFD-05.05–.08; UAT-06. **Screens:** S12–S14.

1. Inbox → Calls; filter by office, staff/AI, outcome and review status.
2. Open authorized call; view metadata, permitted playback, transcript and AI-labeled summary.
3. Review accuracy; correct disposition or summary; complete human QA checklist.
4. Link to permitted record after match review; create callback task if necessary.
5. Assign task and mark review complete; history captures reviewer/time.

```mermaid
flowchart LR
  A[Call list] --> B[Open authorized call]
  B --> C{Recording or transcript available?}
  C -->|Yes| D[Review and correct]
  C -->|No| E[Show capture gap]
  D --> F{Follow-up needed?}
  E --> F
  F -->|Yes| G[Assign callback]
  F -->|No| H[Complete review]
  G --> H
```

**Exceptions:** missing recording not treated as zero calls; AI summary inaccurate → human correction; unauthorized playback blocked. **Exit:** reviewed call or assigned exception. **Acceptance:** record access, signed audio URLs, human corrections and task linkage audited.

### TF07 — Send patient reply and manage reminders (P1)

**Actor:** Front office. **Requirements:** WFD-06.01–.06; UAT-07. **Screens:** S15–S16.

1. Open assigned inbox thread; verify contact, office, channel and consent/suppression state.
2. Select approved template or compose permitted reply; preview recipient and message.
3. Server validates role, purpose, consent, suppression and sending ownership at execution.
4. Send; show queued/sent/delivered/failed states using provider evidence.
5. Assign or resolve conversation. Reminders originate from verified appointment events and use deduplication keys.

```mermaid
flowchart TD
  A[Open conversation] --> B[Compose or select template]
  B --> C{Authorized channel and purpose?}
  C -->|No| D[Block send - show reason and permitted alternative]
  C -->|Yes| E[Preview and submit]
  E --> F{Provider result}
  F -->|Delivered| G[Update thread]
  F -->|Queued| H[Show pending status]
  F -->|Failed| I[Show error and controlled retry]
  G --> J[Resolve or assign]
```

**Exceptions:** opt-out suppresses marketing; unknown consent not opt-in; transactional and marketing policies separate; legacy reminders remain active until controlled cutover. **Acceptance:** duplicate retry produces no duplicate message, demo cannot send real communications.

### TF08 — Staff Smile Studio consultation (P1)

**Actor:** Clinician / treatment coordinator. **Requirements:** WFD-07.01–.07, WFD-03.07; UAT-08/09. **Screens:** S17–S20.

1. Open authorized patient and consultation; record required consent before upload.
2. Upload original privately; validate format/quality; select supported image settings.
3. Display estimated credits, remaining balance and relevant disclosure; reserve credits atomically on submit.
4. Show queued/running status, then result or failure. Reconcile actual usage and release unused reservation.
5. Compare before/after; save version; optionally adjust supported controls or generate video from existing result with separate credit estimate.
6. Save consultation library entry and approved export; audit export. Automatic chart transfer only if verified connector supports it.

```mermaid
flowchart TD
  A[Open consultation] --> B{Consent and access valid?}
  B -->|No| C[Stop or request authorization]
  B -->|Yes| D[Upload original]
  D --> E[Select supported settings]
  E --> F{Budget reservation succeeds?}
  F -->|No| G[Show limit - no generation]
  F -->|Yes| H[Submit async generation]
  H --> I{Job result}
  I -->|Failed| J[Reconcile charges and offer controlled retry]
  I -->|Succeeded| K[Compare and save version]
  K --> L{Need edit or video?}
  L -->|Yes| E
  L -->|No| M[Save library and authorized export]
```

**Exceptions:** unsupported edits hidden; timeout does not automatically charge again; existing media can be viewed/reused without new generation; invalid or inaccessible file rejected. **Exit:** authorized saved result or clearly resolved failed job. **Acceptance:** private URLs, version history, image/video reuse, concurrent budget reservation and failed job reconciliation tested. All previews illustrative, not guaranteed clinical outcomes.

### TF09 — Public Smile Studio and lead capture (P1 conditional)

**Actor:** Prospective patient. **Requirements:** WFD-07.08; UAT-08/09. **Screens:** S21–S23.

Open public WFD page → read disclosure and consent → select office and submit permitted photo → validate file and public quota/abuse checks → generate illustrative preview → optionally request consultation with separate contact/marketing choices → create provisional inquiry routed to office → show callback expectation or verified booking only. If consent declined, offer ordinary contact route; if quota exceeded, offer consultation request without generation. Keep public and staff quotas separate, no public access to private patient library, no ad tracking of sensitive media or data.

### TF10 — Review marketing funnel and request campaign change (P0 demo/P1 live)

**Actor:** Marketing / leadership. **Requirements:** WFD-08.01–.04; UAT-10. **Screens:** S24–S25.

```mermaid
flowchart LR
  A[Select date and office] --> B[Load approved aggregate reports]
  B --> C{Coverage and denominators valid?}
  C -->|No| D[Show unknown or unavailable and investigate]
  C -->|Yes| E[Compare funnel and costs]
  E --> F[Create campaign request]
  D --> F
  F --> G[Authorized approval]
  G --> H[The Ward executes separately and logs outcome]
```

**Exit:** documented decision/request with owner, not an automatic ad change. **Acceptance:** source, time period, coverage and denominator visible; $3,015 reported spend and 237 contacts are not automatically a verified paid CPL; zero tracked bookings not zero real bookings. No PHI exports.

### TF11 — Leadership review and operational exceptions (P1)

**Actor:** Leadership / manager. **Requirements:** WFD-04.03–.04, WFD-08.05–.06, WFD-10; UAT-10/11. **Screens:** S26–S29.

Select authorized locations/date → review reconciled production, collections and recall metrics where supported → compare technology actual/reported/estimated expenses → inspect data freshness and exceptions → assign investigation or support request → review resolution. Restricted drilldowns remain inaccessible even from aggregate charts. Missing data is marked unavailable. **Exit:** accountable decision or task; **Acceptance:** source totals reconcile and scope is respected.

### TF12 — Insurance eligibility and payment (P0 discovery/P2 conditional)

**Actor:** Authorized financial/front-office employee. **Requirements:** WFD-09.01–.05; UAT-12. **Screens:** S30–S31.

```mermaid
flowchart TD
  A[Open authorized financial workflow] --> B{Capability approved and enabled?}
  B -->|No| C[Use incumbent approved workflow]
  B -->|Yes| D[Verify patient and payer or payment details]
  D --> E[Submit to approved provider]
  E --> F{Provider confirms result?}
  F -->|Yes| G[Display dated response or confirmed transaction]
  G --> H[Reconcile authoritative record]
  F -->|Pending or failed| I[Exception queue - no false success]
  I --> H
```

Eligibility is not a guarantee of coverage/payment. Payment flow uses approved terminal/processor, no raw card storage; reconcile posting, refunds and reversals separately. Claims only if scope approved. **Exit:** dated eligibility response or reconciled transaction, or owned exception. **Acceptance:** payer/terminal support and parity signed before retirement of incumbent feature.

### TF13 — Invite staff and modify permissions (P0)

**Actor:** Workspace admin. **Requirements:** WFD-01.02–.03, WFD-10.01; UAT-02. **Screens:** S27, S32.

Open team settings → invite email → select least-privilege role and authorized office(s) → review → send invitation → user accepts and completes required MFA → verify access → audit. Changes/revocation invalidate relevant access and sessions; never grant clinical rights implicitly. **Exceptions:** duplicate invitation, expired token, unauthorized role escalation, removed location. **Acceptance:** negative access tests and revocation verified.

### TF14 — Resolve integration failure or usage limit (P0/P1)

**Actor:** Manager / admin / approved support. **Requirements:** WFD-03.05, WFD-10.02–.04; UAT-03/09/11. **Screens:** S11, S28–S29.

Open alert → inspect non-sensitive error, source, timestamp, affected operation and owner → choose permitted retry/reconcile or open support request → verify source before retrying ambiguous operation → record resolution and notify affected staff. Usage limit: see reservations and actual consumption; pause chargeable operation; authorized admin can review budget changes without automatic top-up. **Acceptance:** secrets never displayed; retry idempotent; support access approved/time-limited; restore and rollback rehearsed.

## 8. Screen inventory and design handoff

| ID | Screen / component | Main CTA | Key states | Priority |
|---|---|---|---|---|
| S01 | Branded login / MFA | Sign in | invalid, locked, revoked, recovery | P0 |
| S02 | Location selector | Select office | single office, multiple, none | P0 |
| S03 | Home / daily queue | Open next item | loading, empty, stale, unavailable | P0 |
| S04 | Patient/inquiry directory | New inquiry | filters, pagination, no results | P0 |
| S05 | Inquiry form / duplicate review | Save inquiry | validation, matches, save error | P0 |
| S06 | Record detail / drawer | Add task or action | read-only, pending sync, archive | P0 |
| S07 | Acquisition pipeline | Move stage | empty column, conflict, restricted | P0 |
| S08 | Task / notes / activity | Complete task | overdue, reassigned, failed save | P0 |
| S09 | Schedule day/week | New appointment | stale, no availability, offline | P1 |
| S10 | Appointment drawer | Submit request | pending, confirmed, conflict, rejected | P1 |
| S11 | Sync exceptions | Reconcile | retrying, ambiguous, resolved | P1 |
| S12 | Calls list | Open call | missed, staff, AI, capture gap | P1 |
| S13 | Call detail / QA | Save review | missing audio, AI correction, denied | P1 |
| S14 | Callback queue | Assign callback | overdue, resolved, reassigned | P1 |
| S15 | Unified inbox | Open thread | unread, assigned, resolved | P1 |
| S16 | Composer / templates | Send | suppression, pending, failed, delivered | P1 |
| S17 | Smile Studio consent/upload | Upload | consent absent, invalid file | P1 |
| S18 | Generation settings/job | Generate | budget cap, queued, failed, complete | P1 |
| S19 | Compare/version/video | Save or generate video | version selected, unavailable control | P1 |
| S20 | Private media library | Export approved result | empty, expired URL, denied | P1 |
| S21 | Public Smile Studio landing | Start | disclosure, decline, unavailable | P1 conditional |
| S22 | Public preview | View result | queued, failed, quota exceeded | P1 conditional |
| S23 | Consultation request | Request callback | validation, submitted, no opt-in | P1 conditional |
| S24 | Growth dashboard | Review funnel | incomplete attribution, unknown | P0 demo/P1 live |
| S25 | Campaign request | Submit for approval | draft, pending, approved, closed | P1 |
| S26 | Performance dashboard | Compare offices | restricted, stale, unavailable | P1 |
| S27 | Settings / team | Manage access | admin denied, pending invite | P0 |
| S28 | Usage & billing | Review budget | reserved, actual, limit reached | P1 |
| S29 | Support / integration health | Submit or reconcile | outage, assigned, resolved | P0/P1 |
| S30 | Eligibility | Verify | unavailable, pending, response dated | P2 |
| S31 | Payments | Start authorized payment | pending, confirmed, reversed | P2 |
| S32 | Invite / role editor | Review and invite | duplicate, expired, revoked | P0 |

### Figma organization

Create pages `00 Foundations`, `01 Shell & Access`, `02 Home`, `03 Patients & Pipeline`, `04 Scheduling`, `05 Inbox & Voice`, `06 Smile Studio`, `07 Growth & Performance`, `08 Settings & Support`, `09 Financial Conditional`, `10 Prototype & QA`. Name frames `Sxx / Name / State / Desktop` and create responsive variants for critical workflows. Use 1440px desktop as proposed starting canvas; validate real front-desk monitors and tablet/mobile needs. Use semantic tokens and Untitled UI patterns; no duplicated WFD-only base components. Make prototypes navigable with back paths and explicit error branches. No connection to production systems.

### React component mapping

| Experience | Shared component | Domain extension |
|---|---|---|
| Shell | AppShell, WorkspaceProvider, LocationSwitcher, PermissionGuard | Dental terminology and module configuration |
| Records | RecordTable, RecordDrawer, RecordDetail, FilterBuilder, SavedViewMenu | Patient/inquiry metadata and PMS sync status |
| Pipeline | PipelineBoard, StageSelect, TaskList, ActivityTimeline | Dental acquisition stages and verified outcome rules |
| Schedule | ScheduleCalendar, AppointmentDrawer, SyncStatus | Eaglesoft adapter and authority checks |
| Inbox | ConversationList, MessageThread, Composer, ConsentIndicator | Approved dental templates and routing |
| Calls | CallsTable, RecordingPlayer, TranscriptPanel, QAScorecard | WFD script, office routing and QA rubric |
| Smile | MediaLibrary, CreditMeter, job progress, CompareSlider | SmileStudio generation and consent workflow |
| Reporting | MetricCard, FunnelChart, DateRangeFilter | Dental metrics and provenance |
| Admin | RoleManager, IntegrationHealth, UsageMeter, SupportForm | WFD-specific integrations and policies |

## 9. Cross-flow interaction contracts

| State | UI behavior | Backend behavior |
|---|---|---|
| Loading | Skeleton or progress; prevent repeated submit | Authorized query or idempotent job |
| Empty | Explain no records vs no results; appropriate CTA | Distinguish true zero from unavailable |
| Validation failure | Field-level error, retain safe input | Reject invalid payload |
| Permission denied | Neutral reason and permitted return route | Deny before data retrieval; audit where required |
| Pending external action | Explicit pending label, timestamp and owner | Durable job, reconciliation and retries |
| Stale data | Show source freshness and disable unsafe writes | Prevent authoritative success claims |
| Conflict | Refresh, compare or resolve | Version checks; no silent overwrite |
| Failed / outage | Safe retry or human fallback | Idempotency, health alert, incident ownership |
| Success | Confirm specific result and next action | Persist transaction and relevant activity |
| Destructive action | Explain impact and confirm | Role check, archive/retention and audit rules |

Accessibility: keyboard and screen-reader navigation, clear focus return after drawers/dialogs, status announcements for asynchronous actions, text labels for colors, accessible table selection and keyboard stage movement. Do not rely on drag-and-drop, hover or color alone. Avoid offline PHI caching unless specifically approved. External calls, media and communications must enforce server-side permissions, consent and approved data handling.

## 10. Prototype and validation plan

| Prototype milestone | Flow coverage | Acceptance evidence |
|---|---|---|
| Day 14 | TF01–03 happy and negative paths; TF04/05 feasibility diagrams | Role/location matrix, connector and telephony evidence, validated terminology |
| Day 30 | TF01–03 persistent demo, Home and pipeline | Synthetic inquiry-to-task workflow, permission tests |
| Days 31–60 | Complimentary 30-day experience, TF04–11 scenarios and TF13–14 | Staff feedback; sandbox integration evidence or explicit deferral |
| Days 61–75 | Approved pilot and exception paths | UAT, training, reconciliation, privacy/security approval for enabled features |
| Days 76–90 | Controlled release | Signed feature acceptance, rollback readiness, eligible vendor transition only |

Suggested usability study: recruit representative front-office employees, manager, treatment coordinator and leadership; confirm availability with WFD. Use synthetic records and realistic tasks without coaching. Observe task completion, time, errors, confidence, navigation and recovery. Proposed tasks: create inquiry and callback; switch office and identify restricted record; resolve failed booking; review missed call; send permitted message; create smile image and revisit prior version; explain incomplete funnel. Establish baseline before numeric targets. Record issue severity, evidence, owner and remediation. Do not present research hypotheses as observed findings.

## 11. Traceability and acceptance matrix

| Flow | Parent requirement | UAT | Initial priority |
|---|---|---|---|
| TF01 | WFD-01, WFD-04 | UAT-02 | P0 |
| TF02–03 | WFD-02 | UAT-01/02 | P0 |
| TF04 | WFD-03 | UAT-03/04 | P0 gate/P1 |
| TF05–06 | WFD-05 | UAT-05/06 | P0 gate/P1 |
| TF07 | WFD-06 | UAT-07 | P1 |
| TF08–09 | WFD-07, WFD-03.07 | UAT-08/09 | P1 |
| TF10–11 | WFD-08, WFD-04/10 | UAT-10/11 | P0 demo/P1 |
| TF12 | WFD-09 | UAT-12 | P0 discovery/P2 |
| TF13 | WFD-01, WFD-10 | UAT-02 | P0 |
| TF14 | WFD-03/10 | UAT-03/09/11 | P0/P1 |

## 12. Decisions to validate with WFD

- Confirm actual daily sequence, task ownership, office hours, acquisition stages, role/location access and pilot office (Creekside is only a candidate).
- Confirm approved identity matching, consent policy, follow-up deadlines and escalation scripts.
- Validate Eaglesoft version/topology, read/write connector coverage, appointment rules and chart export.
- Confirm telephone hardware, routing, staff-call capture, recording policy, porting and outage plan.
- Confirm Smile Studio supported edits, video, quotas, retention and public experience consent.
- Validate actual Dental Intelligence insurance/payment/claims usage and vendor renewal obligations.
- Define performance metric denominators, report owners, campaign approval and support responsibilities.

## 13. Source and status

This document expands the directly inspected `WFD-Connect-critical-feature-requirements-v1.md` (sections 1–12) into proposed journeys and interaction specifications. It preserves the parent priorities, role boundaries, Eaglesoft authority and conditional release gates. Screen IDs, route names, UX sequence, sample metrics and research plan are newly proposed design decisions. No new stakeholder interviews, usability tests, vendor API tests or production data validation were performed. Review with WFD and update the parent PRD if approved changes alter requirements.

**First design and development milestone:** TF01 → TF02 → TF03, with Home reflecting the resulting task and activity history. Begin TF04/05 integration feasibility in parallel. Build this vertical slice before expanding to advanced modules.
