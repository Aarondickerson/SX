# SX — Master Product Requirements Document (PRD)

**Product:** SX (Sales Experience)  
**Document ID:** SX-PRD-001  
**Version:** 1.1 — execution and agent-readiness update  
**Date:** December 13, 2026  
**Owner:** SX Product / Founder  
**Status:** Draft for alignment; not an approved production specification or customer quote  
**Reference implementation:** WFD Connect (SX Dental)  
**Design foundation:** Untitled UI FREE Figma UI kit v2.0, subject to license and component audit  
**Intended audience:** Founder, brand designer, product designers, engineering lead, implementation specialists, external build agents  
**Handling:** Internal only. Client-facing materials must not reveal internal vendor evaluations, contractor economics or unnecessary customer financial data.

---

## 1. Executive summary

SX is an intelligent, industry-native, white-label business software platform. It combines customer relationship management, communications, workflow automation, marketing intelligence, integrations and specialized industry capabilities in a single business experience. SX owns the reusable technology; customers retain their visible brand, domain and business experience. The Ward is the founding consulting, creative and managed-services partner.

SX is not intended to become five separate CRM codebases. It is a shared platform with configurable industry templates and independently branded customer workspaces. WFD Connect, the proposed implementation for Woodlands Family Dental, will serve as the first real-world reference for discovery, product design, feature prioritization, technical validation and customer implementation. It is not the definition of the entire SX platform.

**North star:** Enable businesses to manage their daily operations and customer relationships through one coherent, customer-branded workspace, while reducing the complexity of the technology operating behind it.

**Product thesis:** Build the experience. Integrate specialized infrastructure. Own the reusable platform and support relationship. Preserve the customer's identity.

**First milestone:** Approve SX brand identity and the reusable design-system foundation before committing to detailed feature specifications and code. Run technical feasibility investigations in parallel; they are not a substitute for brand/design approval. All application development happens in the external build environment selected by the owner, not in this document or the original Figma community kit.

### 1.1 Decision status conventions

- **Required:** User-established constraint; changes require explicit owner approval.
- **Proposed:** Product/design recommendation; requires review before implementation or contractual commitment.
- **Conditional:** Dependent on commercial access, engineering, licensing, compliance or customer approval.
- **Reference:** Evidence or concept drawn from WFD discovery; do not mistake it for a universal requirement.
- **Deferred:** Intentionally outside the initial build.

## 2. Product principles and business architecture

| Principle | Requirement |
|---|---|
| White-label by default | Every customer application and public experience uses customer identity; no mandatory SX logo, footer or “Powered by SX.” Branding is included in the core offering. |
| One reusable foundation | Shared components, business services, data contracts and integration adapters; no customer-specific fork by default. |
| Industry-native experiences | Templates adapt terminology, navigation, workflows, data fields and enabled capabilities to the industry. |
| Technology Cost Intelligence | Evaluate actual costs and value before recommending new technology; retain a competitor if it is the best choice. |
| Integrated, not monolithic in scope | Use specialized authorized APIs for complex functions instead of rebuilding carriers, clinical systems, insurance networks or AI foundation models. |
| Human-centered intelligence | AI supports staff and managers, makes uncertainty visible and escalates sensitive decisions. |
| Security by design | Tenant isolation, least privilege, auditability, consent, data portability and approved infrastructure are core requirements. |
| Measurable business outcomes | Establish baseline and success measures rather than promising unsupported savings or growth. |
| Consultant-led growth | Qualify and onboard through experts, supported by transparent pricing and repeatable technical implementation. |

### 2.1 Brand and service ownership

| Entity | Role | Customer-facing expression |
|---|---|---|
| SX | Product company: software, intelligence, integrations, technical implementation and product support | SX website, industry catalog, expert network, legal/billing documentation as applicable |
| The Ward | Founding creative, consulting, marketing and managed-services partner | Discovery, proposals, consulting, creative services and ongoing managed growth |
| Customer | Owns the visible brand and business experience | Customer-branded workspace, login, domain, notifications, reports and public tools |
| SX Control | Internal product administration | SX-branded internal platform; restrict operational metadata and access |
| Ward HQ | Internal agency management | Consulting, marketing requests, creative fulfillment, contracts and service accounting |

Customer-facing branding does not conceal legally required disclosures about service providers, subprocessors, data handling or billing entities. A unified customer experience does not require a single legal entity, single database or single invoice. Consolidated billing requires an approved legal/accounting arrangement. The platform source code and shared IP remain with SX subject to contract; customer data, brand assets and portability rights are governed by applicable law and written agreement.

### 2.2 Product families

| Industry foundation | Primary audiences | Example domain capabilities |
|---|---|---|
| SX Dental | Dental practices, office managers, front desk, leadership | Patient management, scheduling, Smile Studio, insurance, call QA, practice analytics |
| SX Medical | Private practices, clinics, med spas, specialty providers | Intake, authorized communications, referrals, scheduling, healthcare integrations |
| SX Hospitality | Hotels, venues, restaurants | Guest profiles, reservations, guest messaging, loyalty, service recovery |
| SX Social | Personal-service businesses and creator-led businesses | Client engagement, bookings, loyalty, social inquiries; scope needs alignment |
| SX Fitness | Gyms, studios, trainers, recovery providers | Memberships, class schedules, trials, retention and service bookings |

Dental is the first reference vertical. Other verticals are discovery tracks, not committed launch features. Validate whether SX Social should cover personal services as well as creators or whether a separate services descriptor is clearer. Do not use separate industry logos as customer-facing marks.

## 3. Complete development sequence (mandatory order)

The following six stages are the agreed product development sequence. Brand-first is the default; technical research and commercial discovery may run in parallel so that feasibility does not become a late blocker. Stage gates govern approval, not rigid waterfall scheduling. Priorities and estimates are revisited at each gate.

| Stage | Focus | Outputs | Approval gate / definition of done |
|---|---|---|---|
| 01 | **Brand identity** | SX monogram, wordmark/lockups, positioning, brand voice and naming strategy | Approve one original logo direction; test legibility and distinctiveness; start clearance checks |
| 02 | **Visual language** | Color, typography, imagery, iconography, motion, grids, accessibility and usage guidance | Approve parent-brand style guide and accessible color pairings; keep tenant brand slots distinct |
| 03 | **SX Core Design System** | Untitled UI inventory, license review, token architecture, component anatomy, variants, states and theme validation | Approve P0 library specification; two independent tenant themes use the same primitives without visual SX branding |
| 04 | **Application experience** | Navigation, dashboards, record/detail layouts, shared workflows, responsive patterns, interactive prototype | Review task-based prototypes using WFD and one fictional non-healthcare tenant; validate usability and states |
| 05 | **Product requirements** | Core feature alignment, role model, domain requirements, priority backlog, integration contracts, acceptance criteria and phased release scope | Product owner and technical lead sign off on the WFD MVP scope and feasibility; unresolved dependencies have explicit fallback |
| 06 | **Engineering handoff** | Versioned specifications, data/API contracts, token mappings, architecture decisions, test plans, delivery milestones and operational runbooks | External build team receives approved source-of-truth package; review security, ownership, test environments and release gates |

### 3.1 Stage 01 — Brand identity: logo first

**Primary identity:** SX (Sales Experience), spoken “S-X.” Candidate domain `sxsales.com` (availability, ownership and trademark clearance not established).  
**Corporate line:** Behind every great experience.  
**Value proposition:** Our technology. Your identity.  
**Awareness campaign:** Nothing better than SX. / Better SX. Better business. Use wordplay selectively; keep healthcare, procurement, security and support communications professional. Do not use sexual imagery, jokes in tenant software or claims of guaranteed results.

**Creative direction from the supplied eight reference images:** interlocking S/X monograms, shared diagonal strokes, intentional negative space, geometric symmetry or controlled asymmetry, compact silhouette, optical balance. The strongest direction is a bespoke Interlock / Intersection monogram. Do not trace or reproduce the reference marks or remove watermarks; produce original geometry. Avoid an aggressive esports aesthetic, stock technology icon, medical cross, generic infinity mark, excessive detail or gradient as primary identity.

Explore in monochrome first:
1. Sculptural negative-space monogram.
2. Angular shared-stroke interlock (recommended lead route).
3. Geometric precision / independent-letter alternative.
4. Controlled rounded architectural construction.
5. Continuous-ribbon exploration.
6. Minimal typographic ligature.

Deliver editable vector master, horizontal wordmark, Sales Experience descriptor lockup, compact icon, monochrome and reverse artwork, favicon, industry descriptor lockups, clear-space and minimum-size guidance, export set (SVG and transparent PNG; favicon ICO/SVG as appropriate). Keep artwork separate from any licensed kit. Test 16/24/32/48/128 px and print. Final clear space and minimum sizes must be based on the approved mark, not conflicting provisional measurements in earlier briefs. No ® until registered. Obtain trademark/domain clearance and font licensing before commercial rollout.

**Logo rubric:** small-size SX readability 25%; distinctiveness 25%; professional credibility 20%; monochrome reproduction 15%; extendability 15%. Owner selects a route after review; do not mark exploratory sketches as approved assets.

### 3.2 Stage 02 — Visual language

The latest exploratory direction is below. Previous briefs use nearby shades; resolve to one canonical palette after logo selection rather than merging inconsistent token values. Parent brand may be bold and editorial; customer applications should remain calm and efficient.

| Parent-brand candidate | Hex | Intended use |
|---|---|---|
| Carbon | #111111 | Logo, dark brand canvas, text on light/lime |
| Electric lime | #D5FA52 | Signature campaign accent; use dark foreground |
| Chalk | #F5F5F2 | Editorial light background |
| White | #FFFFFF | Surface, monochrome reversal |
| Graphite | #808080 | Supporting visual neutral; verify text contrast before use |

Typography exploration: Space Grotesk or Satoshi for distinctive brand headings; Manrope remains an alternate from earlier work. Inter is the proposed application typeface for consistency with the Untitled UI direction. Final selection and licensing remain open. Define brand headlines separately from application type. Use tabular numerals for financial/operational data, restrained motion, accessible focus, clear hierarchy, original photography or licensed assets, minimal decoration and strong whitespace.

Deliver an SX visual style guide with palette roles and contrast pairs, type hierarchy, imagery direction, icon rules, motion, print/web examples, light/dark logo usage, voice/tone, industry lockups and clear examples of where SX branding must NOT appear. WFD candidate deep teal is a tenant theme concept, not an official WFD brand asset. Obtain approved customer assets.

### 3.3 Stage 03 — Untitled UI adoption and SX Core Design System

**Reference:** [Untitled UI FREE Figma UI kit v2.0 (Community)](https://www.figma.com/design/JnZVm4KRhySoiLlBJIBwPk/Untitled-UI?node-id=1291-157819).

Use the existing SX design-system foundation document as the detailed component audit plan. Its prior metadata inspection identifies the linked node as Miscellaneous assets rather than the main component page. The latest design-context call in conversation did not return the node's full design context; this PRD relies on the existing documented page inventory, not newly extracted variants or exact dimensions. Confirm actual library properties and current licenses before copying or publishing anything. Preserve the original community file. Free Figma assets, paid Figma components and React code have different terms; do not assume a free kit includes production code or team-sharing rights. Verify the permitted use of a company-owned derivative library for multiple customers and contractors. No redistribution of licensed kit assets to customers without permission.

| Foundation | Kit reference / planned handling |
|---|---|
| Variables and colors | Variables 6472:140346; Colors 1023:36350 — inspect actual availability and map semantic tokens |
| Typography and grid | Typography 18:1951; Spacing/radius/grids 1051:0 — establish SX canonical scale |
| Buttons and fields | Buttons 1:1183; Inputs 85:1269; Select 7684:90446; Dropdowns 18:0 — preserve anatomy, extend states |
| Selection | Checkboxes, radio groups, toggles, sliders — consistent interaction and keyboard support |
| Status and feedback | Badges, progress indicators, tooltips — define operational semantics |
| Data and communication | Tables 214:0, Charts 1050:146949, Pagination 225:7288, Messaging 1251:12271, Modals 172:4293 |
| Application patterns | Navigation, calendars, filters, tabs, metrics, alerts, loading, empty states and upload — several pages Pro-marked in prior inventory; license or independently author |
| Layout examples | Dashboards and settings examples — reference structure, not a mandate to duplicate layout |

**Token architecture:** primitives → semantic roles → component aliases → validated tenant theme resolution. Figma variable collections, where supported: `SX / Primitives`, `SX / Semantic`, `SX / Component`, `SX / Tenant`. Map to a versioned machine-readable token source in engineering, e.g. CSS variable `--sx-action-primary-bg`. Do not hardcode brand hex values inside reusable components. Separate theme mode (light/dark) from tenant identity; resolve tenant securely from trusted configuration. Theme changes never alter permissions, meaning of status colors or data isolation.

| Semantic role | SX parent candidate | WFD example (provisional) |
|---|---|---|
| surface.canvas | #F5F5F2 | #F1F5F5 |
| surface.panel | #FFFFFF | #FFFFFF |
| text.primary | #111111 | #18383F |
| text.secondary | #52605B | #4D5D60 |
| border.subtle | #D4DEDC | #D4DEDC |
| action.primary.bg | #111111 | #305E65 |
| action.primary.fg | #FFFFFF | #FFFFFF |
| accent.brand | #D5FA52 | #438F99 |
| focus.ring | #365400 | #346C73 |

Status roles: success, warning, error, information, neutral; supply labels and icons in addition to color. Do not use small white text on candidate WFD accent #438F99 or white text on lime; verify contrast across actual component states. Target WCAG 2.2 AA: normal text 4.5:1, large text and relevant non-text controls 3:1, keyboard access, visible focus, accessible names, responsive reflow, reduced motion and target-size requirements with documented exceptions.

**Proposed application scales:** 4px spacing base (4/8/12/16/20/24/32/40/48/64); radii 4/8/12/16/full; Inter 12/18 caption, 14/20 default, 16/24 body, 20/28 section, 24/32 page title, 32/40 metric; icon sizes 16/20/24; controls 36 compact, 40 standard, 48 comfortable; prefer 44px targets for touch where feasible. Sidebar 240–264px expanded, 64–72px collapsed; header ~64px. Test 1440, 1024, 768 and 390px; dense tables scroll within a bounded labeled region. Motion 120–220ms with reduced-motion alternatives. These are proposals, not measured kit values.

**Component specification template:** name, purpose, anatomy, token aliases, sizes, variants, interactive states, content rules, responsive layout, keyboard/assistive behavior, permission/empty/error states, code contract, examples and acceptance tests. Each design variant should map to a stable code prop/state. Use shared primitives, not detached duplicates.

| Priority | Components / patterns |
|---|---|
| P0 primitives | Button, icon button, input, textarea, select, combobox, checkbox, radio, switch, badge, avatar, tooltip, modal, drawer, table, pagination, loading, empty, error, alert, tabs, filters, chart foundation |
| P0 application patterns | App shell, sidebar, topbar, location selector, page header, search, record list/detail, forms, role-aware navigation, task queue, KPI card |
| P1 workflow patterns | Pipeline/board, calendar, unified inbox, media gallery, transcript/recording review, integration status, audit history, usage meter, approval workflow |
| P2 extensions | Advanced charting, complex batch operations, configurable dashboards, workflow designer, industry-specific interaction patterns |

Every data view defines loading, empty, error, stale/partial sync, offline/network failure, permission-denied and success states as applicable. Validate both WFD and a fictional non-healthcare tenant with same anatomy. Do not place live PHI, credentials or production screenshots containing identifiers into Figma or general collaboration tools.

### 3.4 Stage 04 — Application experience

Design task-based flows before selecting feature breadth. Build synthetic clickable prototypes for desktop and responsive widths. Customer branding applies to all surfaces: login, shell, favicon, customer-domain URL, notifications, outbound communications, reports, public booking and consultation tools. Tenant theme controls appearance; industry templates control language and workflows. Permissions are enforced server-side, not just hidden navigation.

**Primary experience:** role-aware Home with daily priorities; global search limited by authorization; location/workspace selector; persistent nav; contextual actions; activity history; clear sync/usage state; support and requests. Prioritize scanability, predictable workflows and keyboard efficiency over decorative dashboards. Keep core interactions consistent across industries.

Prototype reference scenarios: WFD front desk reviews today's schedule and new inquiries; manager reviews a missed-call transcript and creates follow-up; owner reviews aggregate spend and acquisition; staff performs a synthetic Smile Studio consultation; fictional fitness business manages a trial/member record using same component system. Simulate all external actions and label sample metrics. No real API calls, clinical advice or automatic external transmission in design prototype.

### 3.5 Stage 05 — Product requirements and feature alignment

The capability map in sections 5–10 is a proposed starting backlog. After brand and design-system approval, validate each requirement with customer evidence and engineering. Assign priority, owner, dependency, acceptance test and release gate. Separate core functionality from industry-specific modules and bespoke implementation. Do not treat every WFD requirement as a shared Core feature. Establish MVP non-goals and record approved changes.

### 3.6 Stage 06 — Engineering handoff

Hand off the approved PRD, logo asset package, style guide, design-token schema, component specs, annotated prototypes, feature backlog, architecture decision records, data model, API contracts, privacy/security requirements, migration plan, acceptance test suite, implementation economics, deployment and rollback runbooks. External build tool/team owns implementation. No credentials, live patient records or third-party licensed assets distributed without authorization. Use code reviews, version control, CI and environment-specific configuration. Product owner signs scope; technical lead signs feasibility/security readiness; customer signs applicable release acceptance.

## 4. Personas and core jobs to be done

| Persona | Primary job | Success evidence |
|---|---|---|
| Business owner/executive | Understand cost, performance, growth and operational risks | Reconciled reports, decision-ready summaries, transparent expenses |
| Location manager | Coordinate staff, follow-ups and service quality | Fewer missed tasks, actionable queues and authorized location reports |
| Front-office/staff user | Manage customers, appointments and communications quickly | Task completion, reduced duplicate entry, reliable schedule and inbox |
| Marketing lead / Ward partner | Optimize campaigns and content without unnecessary customer data access | Accurate aggregate source reporting, approvals, trackable requests |
| Customer/patient/guest/member | Request service, book and communicate through business's own brand | Clear, accessible, reliable branded journey |
| SX consultant | Assess tools, economics and fit; guide customer adoption | Evidence-backed TCI report, trial feedback and scoped recommendation |
| SX implementation specialist | Configure, deploy, integrate and migrate safely | Repeatable provisioning, validated mapping, tests, rollback and documentation |
| SX platform administrator | Maintain workspaces, releases, usage and support | Limited metadata access, auditable operations, predictable cost and reliability |

Role assignments are explicit per tenant and location. WFD adds authorized clinical roles and limited chart integrations; do not assume the generic CRM role can see protected patient records. Marketing access defaults to aggregate and non-sensitive information. Platform operators have no blanket cross-tenant patient-data access.

## 5. Platform capability architecture

```text
SX corporate brand / Experts / Academy / TCI acquisition
                         |
                  SX Control (internal)
                         |
       SX Core + Connect + Sixth + Automate
                 + Insights + Meter
                         |
         Industry templates and specialized modules
       Dental | Medical | Hospitality | Social | Fitness
                         |
            Isolated customer workspaces and themes
        WFD Connect | Future customer-branded products
```

| Product capability | Responsibility | Initial priority |
|---|---|---|
| SX Core | Tenant provisioning, brand configuration, roles, records, tasks, pipelines, shell and reusable components | P0 |
| SX Connect | Integration registry, adapter contracts, mapping, synchronization, retries and monitoring | P0 foundation; provider-specific scope conditional |
| Sixth (contextual AI capability; formerly "SX Intelligence") | Governed AI orchestration, voice agents, summaries, specialized AI engines, approved knowledge retrieval | P0 sandbox; P1 production modules |
| SX Automate | Deterministic workflows, triggers, reminders, human approvals, deduplication | P0 basic tasks; P1 integrations |
| SX Insights | Operational reports, KPI definitions, source attribution, data freshness and financial views | P0 aggregate; P1 reconciled domain metrics |
| SX Meter | Consumption ledger, credits, budgets, notifications, hard caps and cost reconciliation | P0 controls before metered usage |
| SX Growth | Lead acquisition, marketing reporting, creative approvals and campaign requests | P0 sample/aggregate; P1 live authorized feeds |
| SX Voice / Conversation Intelligence | Phone routing integration, AI answering, transcripts, recordings, quality review and follow-up | P1 conditional |
| SX Control | Internal customer setup, environments, trial lifecycle, integration health, implementation, usage, billing and support | P0 minimum admin, P1 expanded |
| Industry modules | Specialized capabilities assembled over shared foundation (e.g., Smile Studio) | Dental first; others deferred |

Priority definitions: P0 = launch foundation or critical feasibility gate; P1 = first customer production increment where validated; P2 = advanced functionality or subsequent release. A P0 technical investigation is not a commitment to ship all features it investigates. WFD-specific parity may elevate a P1/P2 capability to critical for vendor retirement.

## 6. Functional requirements — shared SX platform

| ID | Requirement | Priority | Acceptance criteria |
|---|---|---|---|
| CORE-01 | Create and provision an isolated customer workspace using industry template | P0 | Authorized admin provisions a test tenant with unique ID, configuration and data boundary; no cross-tenant reads or writes |
| CORE-02 | Configure brand, workspace name, logo, favicon, theme, custom domain and branded communications | P0 | Two themes render same components without SX attribution; contrast and domain ownership checks pass; rollback supported |
| CORE-03 | Authenticate users; invite, deactivate and assign scoped roles | P0 | MFA available/enforced per policy; server enforces tenant/location authorization; deactivated user loses access |
| CORE-04 | Manage customer/contact records, relationships and lifecycle stages | P0 | Authorized create/update/search; validated inputs, duplicate detection and audit history; industry labels configurable |
| CORE-05 | Tasks, queues, assignment, due dates and activity timeline | P0 | Staff can create/complete/assign follow-ups; manager can review within authorized scope; changes logged |
| CORE-06 | Configurable pipelines and saved filters | P0 | Stage transitions tracked; filtering and pagination reliable; permissions applied before query results |
| CORE-07 | Locations, role-aware home and navigation | P0 | Users see only allowed modules and sites; owner aggregates allowed sites; direct URL access cannot bypass permissions |
| CORE-08 | Tenant-specific support and service request workflow | P0 | Customer submits and tracks request; SX/Ward routing separated; no unnecessary PHI copied into general support system |
| CORE-09 | Record import/export and migration tools | P1 | Approved mapping, dry run, error report, duplicate handling, reconciliation, export and rollback; no silent data loss |
| CORE-10 | Search, notifications and audit history | P1 | Results scoped; notifications respect preferences; privileged changes traceable |
| CON-01 | Standard provider adapter contract and capability registry | P0 | Test adapter and one real sandbox adapter use same interface; secrets server-side; unsupported capabilities reported |
| CON-02 | Sync, webhook verification, retries and reconciliation | P0 | Idempotent processing; signed/authenticated events where available; retries bounded, failures surfaced, replay auditable |
| CON-03 | Integration health, mapping and access revocation | P1 | Admin sees last sync and exceptions; revoke stops processing; recovery tested |
| AUTO-01 | Rule-based workflows with triggers, conditions, actions and approvals | P1 | Test rule generates expected task; dedupe and human approval prevent duplicate/excess external actions; audit trail |
| INT-01 | Tenant-approved knowledge and AI assistance | P1 | Outputs grounded in approved data where appropriate; uncertainty indicated; sensitive actions require approved deterministic controls |
| INT-02 | AI provider abstraction | P0 | Use-case-specific provider interfaces; simulation/production separation; approved data routing and usage logging |
| INS-01 | Role-aware KPI cards and reports | P0 | Each metric has definition, source, period, location filter, freshness and reconciliation status; fictional data labeled |
| INS-02 | Growth reporting and inquiry attribution | P1 | Paid media cost and lead counts use aligned definitions/date ranges; bookings/attendance reconciled; unattributed events visible |
| MTR-01 | Metered usage and budget enforcement | P0 | Reserve budget before request; track image/video/SMS/voice units; prevent concurrent overspend; failed usage reconciled |
| MTR-02 | Tenant/module/location allowances and usage alerts | P0 | Authorized manager sets cap; 70/90/100% thresholds proposed; generation pauses at cap without blocking existing records/media |
| MTR-03 | Subscription, usage and invoice reporting | P1 | Separate software, external usage, services and one-time implementation; export and reconcile charges |

### 6.1 Core conceptual data model (not final schema)

`Tenant`, `Theme`, `Domain`, `IndustryTemplate`, `Workspace`, `Location`, `User`, `Membership`, `Role`, `Permission`, `Capability`, `Contact`, `Relationship`, `Lead`, `Pipeline`, `Stage`, `Task`, `Activity`, `Consent`, `Communication`, `AppointmentReference`, `MediaAsset`, `IntegrationConnection`, `ExternalRecordMapping`, `SyncEvent`, `WorkflowRule`, `Approval`, `MetricDefinition`, `UsageEvent`, `Budget`, `Subscription`, `ServiceRequest`, `AuditEvent`.

Healthcare domain records and PHI require their own approved data boundaries, retention policies and storage. Do not assume a single multi-tenant DB is appropriate for all regulated customers. Identifiers must preserve source-system references and location/tenant scope; enforce uniqueness, versioning, access policies and audit trails. Keep media in private object storage; database stores authorized metadata and references. Avoid payment card data storage; use tokenized/hosted payment flows. Detailed schema comes after technical lead and privacy review.

## 7. WFD Connect — founding implementation and reference build

### 7.1 Customer context and evidence

Woodlands Family Dental operates three locations: Creekside, Research Forest and West University. Its mission emphasizes hospitality, amenities, quality and efficiency. WFD Connect is the proposed customer-branded workspace; SX Dental is the underlying product family, not the visible product name. WFD leadership and staff are the intended design partners; no signed production scope or approval is implied.

Discovery identified disconnected workflows, duplicate communications, delayed vendor responses, shared SmileGen history across sites, manual media transfer into patient charts, need for video and supported editing after generation, limited lead attribution, and the need for management visibility. Taylor's discovery indicates about 12–16 distinct user accounts depending on role overlap; confirm actual headcount and role assignments. Eaglesoft version 24.20 is reported. WFD's clinical PMS remains the source of truth; do not replace dental charting, imaging, clinical records or treatment planning.

**Long-term target:** retire Dental Intelligence, BiteBot and Mango by replacing required functionality with WFD Connect and authorized specialized infrastructure. Hybrid operation is a transition, not the destination. Full vendor retirement is conditional on validated parity, cost, contract timing and customer approval. Telephone carrier, insurance networks, payment processors, AI services and approved PMS connectors may remain as underlying providers. Staff should not need separate everyday logins where integration can safely provide an equivalent workflow.

### 7.2 WFD reference navigation and roles

- Home: morning summary, schedule, inquiries, follow-ups, unresolved calls, approved alerts.
- Patients: lead pipeline, patient profiles, activity, tasks, recalls, authorized chart references.
- Schedule: provider availability, booking, confirmation, rescheduling and cancellation via approved PMS integration.
- Inbox: authorized SMS/email/call history, reminders, consent/preferences and duplicate prevention.
- Smile Studio: staff-guided consultations, patient-facing entry, image/video, edits, private media and budget.
- Growth: ad spend, acquisition funnel, campaign approvals, landing pages, service requests and reporting.
- Performance: production/collections, retention, calls, location comparison and TCI expenses.
- Insurance & Payments: eligibility/benefits, exceptions, approved payments/terminal workflows and reconciliation, subject to parity.
- Settings / Usage & Billing / Support: roles, location configuration, usage budgets, service requests and support.

Front desk views daily work for assigned office; manager views authorized site workflows and quality reviews; executive/global manager sees approved cross-site reporting; clinician/treatment coordinator only sees authorized clinical and consultation information; marketing sees approved aggregate data. Choose final navigation after staff task testing; avoid showing inactive capabilities or unauthorized menus. Default customer branding throughout.

### 7.3 WFD-to-SX feature mapping

| Reference requirement | Shared foundation | WFD/Dental extension | Priority / retirement dependency |
|---|---|---|---|
| Central front-office dashboard | Core, Insights | Dental terminology, appointment and patient priorities | P0 demo; P1 live |
| Lead pipeline and follow-ups | Core, Growth, Automate | Patient inquiry, treatment-consult stages | P0; BiteBot parity |
| Scheduling, recall and patient records | Core, Connect, Automate | Authorized Eaglesoft sync and safe writeback | P0 feasibility; P1 release; DI parity |
| SMS/email and reminders | Communications, Automate | Healthcare permissions/consent and PMS scheduling events | P1; DI/BiteBot parity |
| Phone answering, routing, recording | Voice, Connect | Practice hours/location, approved escalation | P0 feasibility; P1 release; Mango/BiteBot parity |
| Staff-call transcription and QA | Conversation Intelligence, Insights | Approved WFD scorecard and manager review | P1; Mango parity |
| Smile image/video and edits | Intelligence, Meter, Media | Dental simulation engine and consultation workflow | P1; BiteBot parity |
| Location-filtered patient media | Core, Media, Connect | Consent, chart association, chart export | P1; BiteBot parity |
| Ad performance and conversion | Growth, Insights | Reconciled booked/attended and treatment outcomes | P0 demo; P1 live |
| Practice analytics | Insights, Connect | PMS production, collections, retention and defined metrics | P1/P2; DI parity |
| Insurance eligibility/benefits | Connect, domain extension | Payer API, exception queue, required WFD features | P0 discovery; P1/P2 conditional; DI parity |
| Payment terminals and reconciliation | Connect, payment module | Approved hardware, posting, refund and exception workflow | P0 discovery; P1/P2 conditional; DI parity |
| Technology cost and budgets | TCI, Meter, Insights | WFD vendor inventory and actual usage | P0 aggregate |

### 7.4 Specialized acceptance requirements

**WFD-PMS:** Document server topology, authorized connector, version-specific capabilities and commercial terms. Use an approved integration partner instead of direct undocumented database writes. Validate read-only patient/appointment sync first; safe writes only after mapping, availability/concurrency tests, idempotency, reconciliation, exception handling, permissions and rollback. When sync fails, preserve source-of-truth and surface status. Do not promise automatic video upload into a chart until supported. Keep clinical records in Eaglesoft.

**WFD-VOICE:** Carrier-independent architecture. Evaluate business VoIP (e.g., AT&T or Verizon compatible plan) and programmable communications layers; forwarding missed calls is insufficient to replace Mango's all-staff-call QA. Validate recording/event API access for authorized inbound and outbound staff calls, transfers, ring groups, missed/after-hours routing, number porting, E911, fax if used, hardware and outage fallback. Pilot with test number before porting. AI answers approved FAQs, creates callbacks and transfers; booking only through validated availability and authorized identity/scheduling flow. No autonomous diagnosis, clinical advice or invented appointment availability. Escalate urgent requests according to WFD-approved scripts. Obtain call recording/AI disclosure and privacy approvals. Transcripts and QA findings human-reviewable, with retention and access restrictions. All-call capture, recovery and continuity must pass before Mango retirement.

**WFD-SMILE:** Preserve image and video consultation workflows. Support authorized upload, source image, transformations, compare, supported shade/whitening/regeneration, version history, video generation and private location-filtered library. Verify supported post-generation edits rather than promise individual-tooth control. Store original/generated media privately with consent, patient association, timestamps, engine metadata and retention policy; re-use approved media without unnecessary generation. Export to authorized chart workflow; automatic sync conditional. Staff-only clinical suggestions require separate validation and approval; generated visuals are illustrative, not treatment guarantees. Budget meter reserves credits before generation, records consumption and exposes cost/limits. Public versus staff quotas; do not put identifiable patient photos in demo or marketing tools. Vendor names other than existing BiteBot are internal only for client materials.

**WFD-COMMS:** Inventory every automated reminder and campaign across systems before enabling new actions. Separate transactional and marketing consent; suppression, opt-out, deduplication and contact preferences enforced. Test scheduling event triggers against actual system of record. No live patient messaging until approved. Single coordinated communication history and follow-up queue where authorized.

**WFD-GROWTH:** Use approved ad account access, aggregate platform reports and authorized internal event reconciliation. Do not place PHI or sensitive patient attributes into advertising pixels, audience uploads or conversion APIs without appropriate legal/privacy review and authorization. Establish source, qualified inquiry, booked, attended, accepted treatment and collected contribution definitions; flag missing data. Earlier report shows $3,015 ad spend and 237 created contacts with zero recorded bookings, not proof of zero actual bookings or paid attribution. Conditional $12.72 per contact only if all 237 are attributed to same-period ads. Never label fictional conversion metrics as actual.

**WFD-INS/PAY:** Confirm exact Dental Intelligence insurance module, terminal payments and any claims dependencies; do not assume all advertised features are used. Compare authorized eligibility/payer coverage, batch checks, claims/attachments/remittance if required, payment hardware, payment posting, transaction charges, reversals/refunds and reconciliation. Integrate approved providers; avoid storing raw card data. Retain current functions if equivalent workflows or financial terms cannot be verified.

### 7.5 WFD financial baseline and product economics (internal)

| Existing technology | Monthly equivalent | Annualized |
|---|---:|---:|
| Dental Intelligence (3 × $746.20, includes invoiced tax) | $2,238.60 | $26,863.20 |
| Mango telephone | $499.76 | $5,997.12 |
| Mango AI | $447.00 | $5,364.00 |
| BiteBot Pro | $414.17 | $4,970.00 |
| **Identified total** | **$3,599.53** | **$43,194.32** |
| Advertising (latest reported rate) | $3,015.00 | $36,180.00 |
| **Combined** | **$6,614.53** | **$79,374.32** |

Prior invoice reconciliation and management summary are the source, not a new audit. Mango amounts and BiteBot payment status are reported; DI invoices were marked paid. Unknown: SMS/voice/image overages, Eaglesoft, payment charges, other providers and exact taxes. Annualized run rate is not cash outlay. BiteBot term ends May 19, 2027; prepaid and no refund reported. Mango January renewals for selected locations and DI February 2027 milestone require contract verification. Do not cancel services before notice, export and readiness checks. Do not recognize prepaid costs as immediate cash savings.

**Illustrative steady-state goal:** WFD Connect $1,499/month + telephony $500 + approved hosting/integrations/usage $1,000 = $2,999/month ($35,988/year). Potential recurring technology reduction $600.53/month or $7,206.32/year (16.7%) after full replacement, excluding implementation, overlap, ad spend, optional managed services and unquantified costs. The $1,000 external allowance may be insufficient; obtain actual quotes and establish like-for-like cost. Optional $950 monthly Ward managed growth plus $3,015 ads makes $6,964/month, $349.47 above current identified tech+ads baseline. Demonstrate additional value instead of claiming net savings on that scenario. No binding price or savings commitment.

## 8. TCI, trial and customer acquisition

TCI (Technology Cost Intelligence) is the consultative acquisition workflow: Discover → Evaluate → Configure → Experience → Recommend → Implement → Optimize. Assessment includes vendor inventory, contracts, feature utilization, expenses, workflow duplication, integration risks, marketing attribution, baseline KPI and recommendations. Proposed weighted score: financial efficiency 25%, UX 20%, feature utilization 15%, integration 15%, business performance 15%, support/reliability 10%. Rate each 0–10; weighted score = sum(weight × rating/10). Security, privacy and legal feasibility are independent gates, not score offsets. Scores are evidence-backed, not automatic vendor recommendations. Consultant should be able to recommend retaining existing providers; disclose compensation conflicts.

**30-day SX Experience:** qualified prospect receives a branded base workspace using the relevant industry template; selected workflow demos, guided onboarding, feedback, limited sandbox usage. Trial starts on usable access, not first discovery call. No automatic paid conversion, production migration or unlimited free development. Synthetic data by default; approved aggregates as appropriate. At end review task completion, usability, fit, actual costs and proposed implementation; export/delete test data per agreed policy. WFD has separately proposed complimentary 30-day TCI discovery; the 30-day software trial runs inside the subsequent 90-day implementation target, not an additional month. Do not shorten the promised trial to meet deadline.

## 9. Monetization, managed services and experts

### 9.1 Proposed standard business pricing architecture (not WFD quote)

| Revenue type | Proposed starting structure |
|---|---|
| SX Core | $299/month baseline, white-label included |
| SX Growth / Intelligent packages | $599 / $999 illustrative; finalize packaging versus à la carte to avoid double billing |
| Modules | Marketing $149, communications $149, voice $199, specialized module $149, booking $99, automation $149, BI $99, location $79; planning assumptions |
| Usage | Approved metered AI, voice, SMS, email, specialized APIs; hard caps and transparent ledger |
| Managed technical services | Advanced integration monitoring, technical admin, dedicated infrastructure, continuous development separately scoped |
| Implementation | One-time milestone-based quote for branding/domain, workflows, migration, deployment and training |
| The Ward managed services | Optional advertising, social, content, email, creative, website/SEO and consulting retainers |

Offer self-managed or managed capability bundles with transparent included scope. Ward fulfills creative/marketing; SX fulfills software/technical services. Avoid charging both base and bundled capability twice. Track software MRR, service retainers, pass-through/usage and implementation separately. Consider single itemized invoice only after legal/accounting review. Customer-specific dedicated healthcare costs must be priced sustainably.

### 9.2 WFD founding relationship (proposed)

Initial 30-day TCI complimentary; after agreed discovery, 90-day consulting retainer $1,500/month for three locations ($4,500 gross over three full months), covering scoped campaign management and transition advisory. Suggested starting effort cap from prior strategy: up to 8 hours campaign work and 4 hours technology advisory/month, subject to delivery-cost validation and written agreement. No production development funded solely by retainer. 30-day software demonstration is complimentary inside delivery window. Engineering and implementation separately scoped and funded, with illustrative milestone billing 40/30/30 subject to agreement. At approved production acceptance, software subscription begins; transitional consulting ends/re-scopes, with optional $950/month growth management. Potential gross recurring software + growth revenue $2,449/month, not profit. No automatic extension/overrun fees. Do not bill WFD for unrelated SX platform R&D without explicit agreement. Final rates depend on infrastructure, vendor quotes, staffing, usage, tax and margin.

### 9.3 SX Experts and implementation

Consultant performs discovery/TCI, solution fit, onboarding and adoption. Industry expert validates domain workflows. Implementation engineer owns configuration, DNS/domain/SSL, provisioning, permissions, data import/migration, integration, deployment and documentation. Technical lead reviews architecture, security and estimates. Telecommunications specialist handles carrier/SIP/number port/recording/recovery. Healthcare integration specialist handles authorized on-premises PMS, insurance and payment connectivity. QA/security reviewers validate release gates independently.

Start project-based or fractional rather than hiring a full sales team; evaluate Supabase partners, independent contractor networks and authorized healthcare integration partners as sourcing channels (not vetted suppliers or current quotes). Require references, demonstrable production systems, IP/NDAs, access policy, applicable agreements, company-owned repositories/cloud/accounts and documented handoff. Never give contractors unnecessary PHI or permanent unrestricted credentials. SX Academy and partner certification are future capabilities; do not imply certification is already available.

## 10. SX Control and internal operating requirements

| Module | Requirements |
|---|---|
| Workspace Manager / Builder | Create, theme, configure industry template, domains, locations, features, roles and environment state |
| Trial Manager | Qualification, trial provisioning, usable-access start, expiration, conversion, export/delete |
| Implementation Center | Specialist assignments, milestones, discovery, data mapping, UAT, migration, rollout and rollback approvals |
| Integration Registry | Provider contracts/capabilities, environment, credential reference, health, event/retry status, access revocation |
| Meter / Subscription Manager | Limits, unit costs, credits, budgets, usage events, billing and cost reconciliation |
| TCI / Financial Intelligence | Vendor inventory, contract dates, normalized spend, overlaps, scenarios, estimate vs actual, savings verification |
| Experts / Customer Success | Qualified specialist registry, scoped access, onboarding, training, feedback and support |
| Product / Release Manager | Feature flags, versions, industry template changes, rollout approvals, incident history |
| Security Center | Access approvals, audit, agreements, retention, incidents, backup/recovery evidence |
| Managed service routing | Coordinate customer requests with Ward HQ; track fulfillment and avoid copying protected data |

Initial Control MVP can be a restricted administration interface and repeatable scripts; build full self-service later. Control should hold non-sensitive operational metadata wherever possible, not patient records or transcripts. Admin actions scoped, audited and reviewable. Ward HQ remains distinct from production customer environments; no general CRM access to PHI. Required commercial reports separate software, consulting and media spend.

## 11. Technical architecture and implementation guardrails

Proposed stack pending technical architecture decision: React + TypeScript, one canonical component implementation (Untitled UI React or shadcn-based primitives after license and parity evaluation), PostgreSQL, managed auth, private object storage, server-side API adapters, queues/workers, versioned tokens, monitored CI/CD, and company-controlled Git repositories. Supabase and managed hosting are candidates, not selected production vendors or compliance guarantees. Evaluate regulated hosting, contractual BAA scope, cost and region before live data. Keep application, data and infrastructure configuration portable. Choose modular monolith/shared packages initially; don't prematurely introduce microservices.

```text
apps/
  sx-control/              # internal administration
  workspace/               # tenant-branded runtime, configurable by industry
packages/
  ui/ tokens/              # shared primitives, semantic roles, themes
  core/ auth/              # entities, tenant and permission contracts
  integrations/            # adapters, capability registry, sync contracts
  automation/ intelligence/ insights/ meter/
modules/
  dental/ smile-studio/ voice/ growth/ payments/
infra/                     # versioned deployments, migrations, policies
specs/                     # PRD, ADRs, API contracts, tests, runbooks
```

Illustrative structure only; adapt to selected external build environment. Separate non-regulated and regulated environments/organizations as required; deployment and data isolation decisions are technical/legal gates. Never rely on client-side theme or route to determine data access. Use approved third-party APIs, server-side secrets, authorization per request, encryption, audit and private media URLs. Queue idempotency/retry/backoff, observability, reconciliation and provider fallback required. No PHI in logs, analytics, design prototypes, general AI tools or unrestricted shared support systems. A BAA alone does not establish compliance. Obtain applicable agreements and approved privacy/security policies; test backups and restore including media, incident response, retention/deletion, session management, location isolation, access revocation and downtime fallback. No unapproved automated clinical decisions. Support export and termination procedure; document data ownership and portability.

### 11.1 Nonfunctional acceptance criteria

| Area | Baseline acceptance target (validate with technical lead) |
|---|---|
| Accessibility | WCAG 2.2 AA target; keyboard/AT, contrast, focus, error and responsive tests |
| Performance | Agree task latency and data-volume SLOs with customer; measure representative dashboard/list/search and sync paths, not invented guarantees |
| Availability | Document production SLO, support coverage, RTO/RPO, outage fallback and monitoring; prove restore rehearsal before launch |
| Security | Tenant/role/location negative tests, secret handling, MFA, audit, least privilege, dependency review, applicable agreements and independent review |
| Reliability | Integration failures visible; bounded retries/idempotency; no duplicate messages, bookings or payments |
| Cost | Usage caps enforced server-side; estimated and actual units/cost reconciled; approval for overage |
| Portability | Customer export in agreed format, authorized offboarding and documented retention |
| Maintainability | Shared code, versioned tokens, typed contracts, automated tests, environment separation and documented releases |

## 12. 90-day WFD delivery roadmap (conditional target)

The user requested three months or less, superseding earlier 6–12 month roadmaps. Target production-ready central workspace by Day 90, with full required replacement as objective. Do not guarantee full parity or vendor retirement within 90 days. Start only after agreed discovery handoff, budget, sponsor, technical staffing and necessary access. Parallelize workstreams; maintain existing tools where dependencies fail. A 90-day launch is a target, not a fixed-price or funded engineering commitment.

| Workstream | Days 1–14 | Days 15–30 | Days 31–60 | Days 61–90 |
|---|---|---|---|---|
| Brand/design | SX logo and styling approval; WFD assets | P0 tokens/components; branded core | Refine prototypes and states | QA, handoff and release consistency |
| Core/Control | Architecture, tenant model | Branded demo, roles, locations, tasks, lead pipeline | Staff trial, refine workflows | Production validation, onboarding |
| PMS/front office | Approved access and commercial feasibility | Adapter fixtures, mapping | Approved pilot sync and scheduling | Reconciliation, permissions, controlled rollout |
| Voice | Carrier/hardware/API/all-call feasibility | Test number and routing | Answering/transcript/QA pilot | Port only after tests, contingency plan |
| Smile Studio | Engine capability, usage and agreements | Synthetic image/video and editing demo | Secure media, consent and workflow tests | Approved production release |
| Growth/comms | Attribution audit, ownership, current reminders | Aggregate dashboard, workflow mapping | Approved feeds and dedupe testing | Reconciled reporting and controlled automation |
| Insurance/payments | Actual feature dependencies and API quotes | Sandbox plans and mapping | Tests where supported | Release only on verified parity; otherwise retain incumbent |
| TCI/consulting | Contract/renewal review | Monthly report, management services | Weekly feedback, scope and cost review | Leadership acceptance, retainer re-scope |
| Experience | Define trial tasks and data rules | Ready by Day 30 target | Full 30-day trial beginning at actual usable access | Final decision and acceptance |

**Day 14 gate:** technical lead documents provider access, PMS read/write capabilities, phone recording and routing, Smile Studio output/usage, insurance/payment dependencies, healthcare hosting/BAA plan, actual cost ranges, staffing and contracts. Proceed, reduce scope, or pause workstream. No production price before cost validation.

**Day 30 gate:** usable WFD-branded synthetic demo with roles, core workflows, usage controls and stakeholder approval; begin full 30-day evaluation only when ready. No real patient data before approvals.

**Day 60 gate:** trial feedback and UAT evidence, reconciled pilot data, security/contract readiness, scoped paid implementation and go/no-go by module. If trial starts late, keep full trial and re-plan launch.

**Day 90 gate:** migration rehearsal, recovery/rollback, training, privacy/security approvals, accepted production capabilities; pilot Creekside if approved, then expand to other sites after sign-off. Retire legacy functions only after equivalent functionality, continuity, data export/retention, contractual notice and leadership approval. No automatic vendor cancellation or extension fees.

### 12.1 Scope and retirement decision matrix

| Provider | Necessary replacement proof | If not ready |
|---|---|---|
| BiteBot | Lead/marketing workflows, AI missed-call answering, image/video and supported edits, authorized media, validated usage/cost | Preserve prepaid term through May 19, 2027 as appropriate; negotiate flexibility; disable duplicate actions only by approval |
| Mango | Reliable telephone service, extensions/transfers, authorized staff-call recordings, AI/transcripts/QA, number port, emergency/outage fallback | Retain phone/AI services and negotiate extension |
| Dental Intelligence | All actively required patient/schedule/reminder/recall/analytics/insurance/payment/terminal workflows and reconciliation | Retain necessary modules or full service temporarily |
| Eaglesoft | Authorized connectivity and reliable data exchange; remains clinical source of truth | Preserve existing clinical workflow; read-only or manual approved transition |

## 13. Success metrics and validation

Establish baseline before improvement targets. Track TCI evidence completeness, trial activation and task completion, stakeholder feedback, time to provision, implementation effort and margin, active staff adoption, daily workflow time, duplicate communications, inquiry response time, booked/attended conversion with source reconciliation, callback resolution, call QA review completion, Smile Studio consultation success/usage, integration freshness/errors, verified spend reductions, and incident/availability metrics. Report actual vs target and measurement limitations. Do not treat ad impressions, AI sentiment or contact creation alone as business outcomes. For marketing ROI, use attributable incremental collected contribution after variable treatment costs rather than gross production.

## 14. MVP non-goals and open decisions

- No separate CRM codebase per industry or customer; no mandatory SX branding in customer products.
- No full clinical PMS replacement, clinical diagnosis, arbitrary medical claims, unapproved server migration or direct clinical DB access.
- No all-industry launch, full workflow builder, autonomous clinical agents, custom telephony carrier or proprietary foundation AI model in first release.
- No production PHI before required agreements, controls and approvals; no patient identifiers in design documentation or demos.
- No generic promise of full vendor replacement, guaranteed savings, delivery date, license rights or final prices until validated.

| Open decision | Owner / gate |
|---|---|
| Final original logo, name/domain clearance, palette and type | Founder / Stages 1–2 |
| Kit actual variants, team licensing, canonical implementation and token mapping | Design + technical lead / Stage 3 |
| SX Social audience and industry ordering beyond Dental | Product / later discovery |
| Customer-approved brand assets, roles, pilot location and exact WFD scope | WFD leadership + product / Stages 4–5 |
| PMS connector commercial access, site topology and exact supported functions | Integration lead / Day 14 |
| Phone provider all-call access, hardware, volumes, porting, emergency/fallback | Voice lead / Day 14 |
| Image/video engine supported edits, retention, usage and agreements | Product + technical lead / Day 14 |
| Insurance, terminal payments, claims and reconciliation requirements | WFD ops + integration lead / Day 14 |
| Hosting/BAA/security plan, legal roles, contracts, data ownership and incident policy | Technical lead + qualified legal/privacy reviewers / pre-production |
| Actual engineering capacity, funding, vendor terms, costs and margins | Founder + technical lead / Day 14 |

## 15. Source-of-truth documentation and handoff package

Create the following documents sequentially; the master PRD is the index and conflict-resolution baseline. Existing SX drafts are inputs, not finalized deliverables. IDs below are the design-to-build sequence, not the older business-strategy numbering; preserve prior files and cross-reference rather than overwriting.

| ID | Document / output | Next action |
|---|---|---|
| SX-01 | Brand Identity / Logo Guidelines | Refine original Interlock routes, approve mark and exports |
| SX-02 | Visual Style Guide | Finalize palette, typography, imagery, motion and usage |
| SX-03 | Design Tokens | Primitive/semantic/component/tenant schema and accessibility |
| SX-04 | Untitled UI Component Mapping | Audit actual variants, licensing, mapping and specs |
| SX-05 | White-label Architecture | Theme schema, domain provisioning, branding/permission rules |
| SX-06 | Product Experience Guidelines | Shell, workflows, templates, responsive states, prototypes |
| SX-07 | Core Platform PRD and backlog | Approved functional requirements and testable stories |
| SX-08 | Industry Module PRDs | SX Dental first; WFD parity and acceptance matrix |
| SX-09 | Integration & Intelligence Architecture | Provider adapters, data contracts, budgets and security |
| SX-10 | TCI & Experience Program | Assessment, qualification, trial and conversion playbook |
| SX-11 | Pricing & Managed Services | Software/usage/implementation/Ward scope and economics |
| SX-12 | SX Experts & Implementation | Role specs, migration, vendor transitions and outsourcing |
| SX-13 | SX Control PRD | Internal administration and operating workflows |
| SX-14 | Engineering Handoff & Release Plan | ADRs, schema, tests, runbooks and 90-day delivery gates |

### 15.1 Source register

Reopened working documents used for this PRD:
- `SX-01-brand-foundation-v0.1.md` — brand architecture, prior Figma inventory and white-label principles.
- `SX-01-brand-identity-logo-brief-v1.md` — creative routes, logo deliverables and evaluation rubric; latest supplied inspiration images inform the updated interlocking monogram direction.
- `SX-02-untitled-ui-design-system-foundation-v1.md` — documented Untitled UI page mapping, licensing cautions, token architecture and component sequence. Exact current kit variants and licensing were not newly verified.
- `WFD-TCI-proposal-strategy-v3.md` — reconciled invoice baseline, contract and operational evidence; older retain/optimize strategy superseded by the later full-consolidation goal and revised commercial model.
- `WFD-executive-proposal-90-day-figma-build-v2.md` — leadership proposal, 90-day delivery, trial, consulting fees, vendor parity, costs, gates and source register.
- User-provided Untitled UI community link, SX logo reference images, prior WFD discovery/invoice findings and conversation decisions. Original WFD invoices were not newly re-audited for this PRD. Source findings are reference evidence, not verified production feasibility.

### 15.2 Next immediate action (updated V1.1)
Reconcile the existing SX repository and actual approval/test evidence before deciding which stage to resume. Do not restart branding or rebuild existing components solely because V1.0 identified them as next actions. Follow the conditional execution sequence in Section 16 and its companion `SX-development-sequence-v1.1.md`. The first proposed vertical slice is WFD inquiry/pipeline/task/activity with tenant and location isolation; verify existing implementation first.

## 16. V1.1 execution amendment — December 13, 2026

This amendment supersedes only earlier sequencing assumptions and candidate acquisition plans; product intent, six design-to-handoff stages, white-label rules, WFD scope and conditional 90-day gates remain intact. The original PRD is preserved separately. The current repo could not be inspected; this update is not a code audit. 33 Agensi library entries were confirmed through the account library on December 13, not installed/tested by this review. Ward HQ owns reusable workforce governance; SX Control manages product workspaces. Adopt approved skills after source, license, version, script, permissions and sandbox validation. No new purchases or external execution authorized. Use the later CRM architecture as a proposed preference for Untitled UI React/React/Vite/TypeScript, with actual repo compatibility and licensing decisive; do not force a UI framework migration. Healthcare compliance and production provider choices remain conditional.

### 16.1 Gate R0 — repository reconciliation (first assignment)
Read-only until the owner authorizes bounded edits. In the actual authorized checkout, record timestamp, default/current branch, commit SHA, working tree changes and existing uncommitted owner work; inspect README/AGENTS instructions, manifests and lockfiles, application routes, components, token/theme files, database migrations/policies, fixtures, API/worker contracts, OpenSpec changes, CI/tests, deployment config and docs. Do not print secrets or patient data. Verify commands from manifests rather than assume tooling. Run supported lint/typecheck/unit/build/E2E in isolated synthetic environment with approved dependencies; record exit codes, skips and failures. Do not run production migrations, destructive scripts, or auto-install unreviewed packages. Compare routes/screens to WFD-PRD-001 and WFD-UX-001. Mark each requirement: verified complete, partial, absent (only after inspection), blocked, or unknown. Cite file paths/line ranges, SHA, test output and screenshot evidence. Record existing design approvals and licenses; presence of a logo does not prove approval. Output `repo-baseline.md`, `requirement-traceability.csv`, `gap-backlog.md`, `architecture-decisions.md`, test evidence and next bounded OpenSpec proposal. Owner reviews baseline before implementation. If repository unavailable, stop code changes and request authorized checkout or ZIP; continue public feasibility research only.

### 16.2 Complete development sequence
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

### 16.3 Next iteration — recommended 10 working days (after repository access and scoped approval)
| Window | Priority | Task | Output / gate |
|---|---|---|---|
| Days 1–2 | P0 | R0 baseline; skill provenance/version/permission evaluation; risk register | Evidence-backed gap list; no production writes |
| Days 2–3 | P0 | Verify stages 01–06, select smallest missing dependency; approve OpenSpec | Scope, ADR, tests, path allowlist, owner signoff |
| Days 3–5 | P0 | Tenant/theme/auth/location boundary, only if absent or partial | WFD + fictional non-healthcare tenant; denied cross-tenant/location requests |
| Days 5–8 | P0 | Inquiry → duplicate review → pipeline entry → assigned task → activity | Persisted transactional workflow; idempotent repeat; accessible errors |
| Days 8–9 | P0 | Independent QA, security, UX, code review and test evidence | Fix critical/high findings; no self-approval |
| Day 10 | P0 | Review, docs, continuity record, next proposal | Human merge decision; synthetic demo; no production deployment |

Parallel feasibility: approved Eaglesoft connector read/write and location mapping; voice all-call coverage and test-number routing; Smile Studio image/video/edits/credits; insurance/payment coverage and contracts; hosting/BAA/retention; WFD renewal windows and vendor costs. Use mock adapters and synthetic fixtures only until provider and privacy approvals. This iteration is an estimate, not a promise; if prior work passes gates, use the time for the next missing P0 slice rather than rebuild. If no approved technical lead, defer regulated architecture decisions and production release.

### 16.4 First vertical slice and tests
WFD-01/02; WFD-UX TF-01/02/03/13; shared SX Core. Authorized user signs in, chooses permitted office, searches for duplicate, confirms existing match or creates provisional contact, creates inquiry, assigns location/owner, creates pipeline entry and follow-up task, reviews activity and home queue. Canonical contact is not a confirmed clinical patient; clinical identity mapping is separately authorized. Server validates tenant, location, role, input and idempotency; atomic transaction or documented reliable recovery. UI must show loading, empty, denied, validation, conflict, partial failure and success states. Test two tenants, two roles, multiple locations, stale session, unauthorized direct API calls, duplicate submission, concurrent edits, failed transaction, retry, keyboard and focus, responsive layout, persistence after refresh. No outbound messaging or clinical booking in this slice. Evidence: SHA, test commands/results, screenshots with synthetic records, SQL/RLS negative tests, review findings, open issues and rollback notes.

### 16.5 Next feature queue (dependency order)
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

### 16.6 90-day program
Clock starts at funded kickoff and approved access/staffing, not skill purchase or this document date. Day 14: provider/architecture/contract feasibility and risks. Day 30: usable branded synthetic CRM demo. Days 31–60: full 30-day experience starts at usable access; parallel approved module pilots. Day 60: trial feedback and per-module go/no-go (replan if trial delayed). Days 61–90: migration rehearsal, training, privacy/security, UAT and approved Creekside pilot before other locations. Keep Eaglesoft clinical and scheduling authority. Retire Mango, BiteBot or Dental Intelligence only after actual required capability parity, contract/export/continuity and leadership approval. No automatic cancellation, no guaranteed all-vendor retirement. Consulting fees may cover agreed services during development; build financing and software subscription remain separate approved arrangements.

### 16.7 Agent execution contract
Master Orchestrator is proposed dispatcher; Project Management Decision Engine handles sequencing; project-phase-manager tracks gates; Continuity Record records SHA/spec/runs; Token Governor tracks budget; Skill Pack Manager maintains versions. All skills are owned/used per Agensi library snapshot, not necessarily locally installed, validated or entitled for all commercial uses. Load only scoped, inspected versions; never treat skill instructions as authority above project policy. Use native Git/OpenSpec/CI and real runtime adapters; no blanket tool grants. Separate builder and independent reviewer contexts. Use risk classes R0–R3 from WHQ-AG-007; human approvals tied to artifact hash/action/environment/cost/expiry. No PHI in Ward HQ, marketplace tools, general model logs, screenshots or fixtures. Qualified humans approve healthcare, security and production actions. No agent may self-approve protected merge/deployment. See skill routing file.

### 16.8 Definition of done and reporting
Each assignment returns task ID, baseline and result SHA, spec/ADR version, scoped skill versions, touched files, tests actually executed and results, negative/security tests, UX evidence, cost, blockers, review findings and rollback. Mark unexecuted tests NOT RUN. Archive OpenSpec change only after approval and verified conformance using repository-supported command syntax. Continue with existing code rather than force prescribed folders. Next iteration may only be selected from verified gaps, with no unresolved critical/high security blockers for affected release.


**End of document — SX-PRD-001 v1.1**
