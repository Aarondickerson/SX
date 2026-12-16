# SX — Attio-Inspired CRM Architecture & React Development Requirements

**Document ID:** SX-07 — Core CRM Functional Architecture  
**Version:** 1.0 | December 2026  
**Status:** Proposed development specification; not implemented or production validated  
**Parent:** SX Master Product Requirements Document  
**Reference implementation:** WFD Connect (SX Dental)  
**Registered:** 2026-12-13 — companion specification to **SX Master PRD V1.1** (`SX-next-iteration-v1.1/SX-master-product-requirements-v1.1.md`). Ingested read-only under SX-14-ITER-002 Gate R0; resolves ADR-R0-05. Reconciliation record: `SX-next-iteration-v1.1/reconciliation/SX-07-ingestion-and-reconciliation.md`. No application code changed by this ingestion.

## 1. Executive direction

SX (Sales Experience) is an intelligent, industry-specific, white-label business experience platform. Its objective is to consolidate business operations, customer relationships, communications, marketing, intelligence and automation into customer-branded workspaces. The Ward remains a separate strategic, creative and managed-services partner.

Attio is a functional reference, not a required runtime dependency. Untitled UI is the visual foundation; React and TypeScript deliver the interactive experience; Supabase and PostgreSQL are the proposed backend foundation; SX owns its business logic, integration architecture and customer experience.

| Approach | Description | Decision |
|---|---|---|
| Attio as backend | Custom React frontend using Attio APIs for CRM records | Not the default; requires commercial authorization |
| Attio as product reference | Independently implement publicly documented CRM concepts | Recommended |
| Hybrid integration | Optional authorized synchronization for customers already using Attio | Future, subject to terms and approval |

Do not copy proprietary code, branding, restricted assets or internal implementation. Attio's App SDK is intended to extend Attio itself; REST APIs support external integrations. Published licensing and acceptable-use restrictions must be reviewed before any commercial white-label, competitive or benchmarking integration. Attio may also be evaluated for non-sensitive internal sales operations while SX Control is developed. Do not send WFD live patient information to Attio; appropriate healthcare agreements and eligible services have not been verified.

```mermaid
flowchart TD
  A[SX product vision] --> B[Untitled UI: visual foundation]
  A --> C[Attio: public functional reference]
  B --> D[React + TypeScript]
  C --> D
  D <--> E[SX API and business services]
  E <--> F[Supabase / PostgreSQL]
  E <--> G[Approved external integration adapters]
```

## 2. Functional reference model

The most useful Attio concepts are objects, attributes, records, relationships, lists, entries and views. These are general CRM concepts that SX can implement independently.

| Concept | Definition | WFD example |
|---|---|---|
| Object | Business entity type | Patient |
| Attribute | Field describing the entity | Patient status |
| Record | Individual instance | Fictional patient Jordan Smith |
| Relationship | Connection between records | Patient to appointments |
| List / pipeline | Business process collection | New patient acquisition |
| List entry | Participation in a process | An inquiry with a stage and owner |
| View | Saved presentation configuration | Creekside follow-ups |

One canonical contact can relate to many inquiries, appointments, tasks and conversations. A new inquiry or pipeline entry must not create another patient record merely because the person enters a different process.

```mermaid
flowchart TD
  O[Object: Patient] --> A[Attributes: name, phone, location, status]
  O --> R[Record: fictional patient]
  R --> L[Related inquiries and appointments]
  L --> P[Pipeline entries and stages]
  P --> V[Saved table or Kanban views]
```

### Attio-to-SX mapping

| Reference capability | SX requirement |
|---|---|
| Configurable records and tables | Shared entity tables with search, filters, sorting, pagination and permissions |
| Record detail pages | Reusable customer 360 experience with tabs, activity and relationships |
| Lists and pipelines | Configurable process stages, table and Kanban views |
| Workflow automation | Durable event-driven triggers, conditions and authorized actions |
| Reports | Role-aware dashboards and industry-specific metric definitions |

## 3. React development stack

Use Untitled UI React as the primary component foundation rather than introducing shadcn/ui as a second competing design system. Its open-source and premium offerings have different licensing requirements; verify the exact version and assets before commercial use. The supplied Figma kit is [Untitled UI v2.0 Community](https://www.figma.com/design/JnZVm4KRhySoiLlBJIBwPk/?node-id=1291-157819). Exact component and token mapping remains to be inspected and approved.

| Technology | Purpose | Priority |
|---|---|---|
| React | Interactive UI | Required |
| TypeScript | Typed contracts | Required |
| Vite | Build tooling | Required |
| Untitled UI React | UI component foundation | Required |
| Tailwind CSS | Styling and responsive layouts | Required |
| React Aria | Accessible interactions | Required |
| React Router | Navigation | Required |
| TanStack Query | Server state and cache invalidation | Required |
| TanStack Table | Headless table behavior | Required |
| Zod | Runtime validation | Required |
| React Hook Form | Form management where needed | Recommended |
| Zustand | Shared client UI state | As needed |
| dnd-kit | Pipeline drag-and-drop | Recommended |
| Recharts | Reporting visualization | Recommended |
| Storybook | Component documentation | Recommended |
| Vitest | Unit and integration tests | Required |
| Playwright | End-to-end tests | Required |
| Supabase / PostgreSQL | Authentication, persistence, storage and access policies | Proposed required backend |

Select compatible package versions and lock them before implementation. Reuse existing Untitled UI primitives and map tokens rather than recreating parallel component systems.

Example record table layers: Untitled UI renders controls and styles; TanStack Table manages presentation logic; React composes interactions; TanStack Query requests data; SX API authorizes business operations; PostgreSQL persists and constrains data.

## 4. Functional requirements

**Priority:** P0 = initial functional milestone; P1 = mature initial implementation; P2 = later enhancement. Priority does not automatically authorize handling production patient data.

### FR-01 — Workspace management

| ID | Requirement | Priority |
|---|---|---|
| WS-001 | Create customer workspace | P0 |
| WS-002 | Configure business name and logo | P0 |
| WS-003 | Configure colors and typography | P0 |
| WS-004 | Enable industry functionality | P0 |
| WS-005 | Invite and manage employees | P0 |
| WS-006 | Configure business locations | P0 |
| WS-007 | Assign roles and permissions | P0 |
| WS-008 | Configure customer-owned domain | P1 |
| WS-009 | Configure industry terminology | P0 |
| WS-010 | Enable or disable modules | P0 |
| WS-011 | Provision demonstration workspaces | P0 |
| WS-012 | Manage subscription and usage limits | P1 |

```text
WorkspaceProvider
├── WorkspaceSwitcher
├── LocationSwitcher
├── WorkspaceSettings
├── BrandingSettings
├── ModuleManager
├── UserManagement
├── RoleManager
└── SubscriptionSettings
```

**Acceptance:** WFD Connect can be configured without modifying shared React source code. A second workspace cannot read or modify WFD data. Module flags control presentation and server-side entitlements; they are not substitutes for authorization.

### FR-02 — Object management

| ID | Requirement | Priority |
|---|---|---|
| OBJ-001 | Predefined system objects | P0 |
| OBJ-002 | Industry-specific objects | P0 |
| OBJ-003 | Singular and plural object labels | P0 |
| OBJ-004 | Associated attribute definitions | P0 |
| OBJ-005 | Configurable display fields | P0 |
| OBJ-006 | Configurable relationships | P1 |
| OBJ-007 | Customer-defined objects | P2 |
| OBJ-008 | Archive object definitions | P2 |
| OBJ-009 | Object-level permissions | P0 |

Defer unrestricted custom object building. Start with typed shared objects and dental extensions.

| Shared concept | Dental | Hospitality | Fitness |
|---|---|---|---|
| Person | Patient | Guest | Member |
| Organization | Practice | Property | Gym |
| Booking | Appointment | Reservation | Class booking |
| Opportunity | Patient inquiry | Group booking inquiry | Membership inquiry |
| Service | Dental service | Accommodation | Training service |
| Location | Dental office | Hotel location | Fitness facility |
| Activity | Patient interaction | Guest interaction | Member interaction |

### FR-03 — Attribute management

| Type | React component | Example |
|---|---|---|
| Text | TextInput | Full name |
| Long text | TextArea | Authorized consultation notes |
| Number | NumberInput | Visit count |
| Currency | CurrencyInput | Estimated service value |
| Email | EmailInput | Contact email |
| Phone | PhoneInput | Contact number |
| Date | DatePicker | Next appointment |
| Date/time | DateTimePicker | Scheduled visit |
| Single select | Select | Patient type |
| Multiple select | MultiSelect | Service interests |
| Status | StatusSelect | Inquiry stage |
| Boolean | Checkbox / Toggle | Consent recorded |
| User | UserPicker | Assigned staff |
| Relationship | RecordPicker | Associated location |
| File | FileUploader | Authorized document |
| Computed | ComputedValue | Days since last visit |
| AI-generated | IntelligenceField | Approved inquiry summary |

Attribute metadata includes stable identifier, label, type, description, validation, visibility, default, permitted actions and applicable permissions. Validate custom fields on the server. Clinical information must not be treated as unrestricted marketing data. Computed and AI-generated fields must have clear provenance and appropriate edit restrictions.

### FR-04 — Record management

| ID | Requirement | Priority |
|---|---|---|
| REC-001 | Create records | P0 |
| REC-002 | View records | P0 |
| REC-003 | Update records | P0 |
| REC-004 | Archive records | P0 |
| REC-005 | Search records | P0 |
| REC-006 | Filter records | P0 |
| REC-007 | Sort records | P0 |
| REC-008 | Server-side pagination | P0 |
| REC-009 | Individual and multiple selection | P0 |
| REC-010 | Authorized bulk actions | P1 |
| REC-011 | Inline editing | P1 |
| REC-012 | Configurable visible columns | P1 |
| REC-013 | Reorder and resize columns | P1 |
| REC-014 | Potential duplicate detection | P1 |
| REC-015 | Authorized duplicate merge | P1 |
| REC-016 | Authorized import and export | P1 |
| REC-017 | Modification history | P0 |

```text
RecordTable
├── RecordToolbar
│   ├── RecordSearch
│   ├── FilterBuilder
│   ├── SortMenu
│   ├── ColumnSettings
│   └── BulkActionMenu
├── TableHeader
├── TableBody
│   └── RecordRow
│       └── AttributeCell
├── Pagination
├── LoadingState
├── EmptyState
└── ErrorState
```

The table receives metadata, records and permitted actions; it must not contain patient-specific business logic. Provide keyboard navigation, accessible labels, predictable selection and clear bulk-action scope. On failed edits, show errors and restore or reconcile the displayed value.

Illustrative synthetic table:

| Name | Location | Status | Last activity | Owner |
|---|---|---|---|---|
| Jordan Smith | Creekside | New inquiry | Dec 10 | Taylor |
| Alex Morgan | Research Forest | Scheduled | Dec 9 | Front office |
| Jamie Lee | Creekside | Follow-up | Dec 8 | Taylor |
| Casey Williams | West University | Scheduled | Dec 7 | Front office |
| Morgan Davis | Creekside | New inquiry | Dec 6 | Taylor |

### FR-05 — Record detail / customer 360

| ID | Requirement | Priority |
|---|---|---|
| DET-001 | Identity and primary attributes | P0 |
| DET-002 | Configurable properties | P0 |
| DET-003 | Related records | P0 |
| DET-004 | Activity timeline | P0 |
| DET-005 | Create notes | P0 |
| DET-006 | Create and assign tasks | P0 |
| DET-007 | Communication history | P1 |
| DET-008 | Associated media | P1 |
| DET-009 | Industry-specific tabs | P0 |
| DET-010 | AI-assisted summaries | P1 |
| DET-011 | Full-page and drawer experiences | P1 |
| DET-012 | Source and synchronization status | P0 |

```text
RecordDetail
├── RecordHeader
├── RecordSummary
├── RecordProperties
├── RecordActions
├── RecordTabs
│   ├── ActivityTimeline
│   ├── RelatedRecords
│   ├── TaskList
│   ├── ConversationHistory
│   ├── MediaLibrary
│   └── IndustryExtension
└── IntelligencePanel
```

WFD example: Activity, Appointments, Communications, Tasks, Media and Details tabs; display the assigned location, inquiry status and staff owner. Dental adds Smile Studio and appointment history; fitness adds training and memberships. Show only authorized data. Do not show a failed external appointment as confirmed.

### FR-06 — Lists, pipelines and views

| ID | Requirement | Priority |
|---|---|---|
| PIPE-001 | Predefined industry pipelines | P0 |
| PIPE-002 | Configurable stages | P0 |
| PIPE-003 | Add existing records to a process | P0 |
| PIPE-004 | Move entries between stages | P0 |
| PIPE-005 | Assign entry ownership | P0 |
| PIPE-006 | Follow-up deadlines | P0 |
| PIPE-007 | Table and Kanban views | P0 |
| PIPE-008 | Stage transition history | P0 |
| PIPE-009 | Stage-triggered workflows | P1 |
| PIPE-010 | Conversion and time-in-stage metrics | P1 |
| PIPE-011 | Customer-defined pipelines | P1 |
| PIPE-012 | Multiple inquiries per patient | P0 |

```mermaid
flowchart LR
  A[New inquiry] --> B[Contacted] --> C[Scheduled] --> D[Attended] --> E[Completed]
```

Support drag-and-drop and equivalent keyboard/menu actions. Persist transitions, actor, timestamps and permitted stage changes; prevent duplicate automation from retries. Distinguish completed, lost, cancelled and other outcomes as required by the validated process.

Saved views persist object/pipeline ID, filters, sort, visible columns, layout, owner and sharing permissions. A saved view is not a security boundary.

| View | Example configuration |
|---|---|
| Today's appointments | Appointment date = today in office timezone |
| Creekside follow-ups | Location = Creekside; task status = open |
| New website inquiries | Source = website; stage = new |
| Unconfirmed appointments | Confirmation = pending |
| Missed-call opportunities | Call outcome = callback required |
| Leadership overview | Authorized aggregate data across locations |

### FR-07 — SX Automate

Start with an execution engine and predefined workflows; defer a sophisticated visual editor until the core is stable.

| Component | Responsibility |
|---|---|
| Trigger | Starts workflow |
| Condition | Evaluates permitted rules |
| Action | Executes authorized operation |
| Delay | Schedules future operation |
| Approval | Human decision gate |
| Execution log | Outcome and audit trail |
| Retry | Recover temporary failures |
| Usage control | Enforce consumption budgets |

Initial triggers: record created/updated, stage changed, task completed/overdue, appointment created/updated, inbound call completed, approved form submitted, scheduled event.

Initial actions: create task, assign employee, update record, internal notification, authorized email/SMS, approved AI summary, pipeline update, approved integration call.

```mermaid
flowchart TD
  A[Website inquiry received] --> B[Validate and check duplicates]
  B --> C{Matching authorized contact?}
  C -- Yes --> D[Link inquiry]
  C -- No --> E[Create provisional inquiry record]
  D --> F[Create pipeline entry]
  E --> F
  F --> G[Assign location follow-up task]
  G --> H[Send acknowledgment only if permitted]
  H --> I[Log execution and outcome]
```

Execute durable server-side jobs even when React is closed. Use idempotency keys, bounded retries, backoff, failed-job review and audit history. Do not duplicate messages, bookings or payment operations. Check authorization, consent and budgets at execution time.

## 5. Database architecture

Use hybrid relational and configurable-field architecture. Typed columns and foreign keys protect important business relationships; validated JSONB supports approved custom fields. Index frequently searched and filtered fields. Avoid a universal untyped JSON store for critical healthcare and financial records.

| Table | Responsibility |
|---|---|
| workspaces | Organizations |
| workspace_branding | White-label configuration |
| locations | Business locations |
| workspace_memberships | Staff access |
| roles | Permission groups |
| object_definitions | Object metadata |
| attribute_definitions | Field metadata |
| contacts | Canonical contact records |
| opportunities | Acquisition or sales opportunities |
| appointments | Scheduled business activities |
| pipelines | Business processes |
| pipeline_stages | Process stages |
| pipeline_entries | Process participation |
| saved_views | Presentation configuration |
| tasks | Assigned work |
| notes | Authorized annotations |
| activities | Business timeline |
| conversations | Communication threads |
| messages | Communication events |
| call_records | Authorized telephone history |
| media_assets | Secure file metadata |
| workflows | Automation definitions |
| workflow_runs | Execution history |
| integration_connections | External service configuration |
| external_record_mappings | Source-system identifiers |
| audit_logs | Security and admin history |
| usage_events | Metered consumption |
| subscriptions | Commercial configuration |

```mermaid
erDiagram
  WORKSPACES ||--o{ LOCATIONS : contains
  WORKSPACES ||--o{ WORKSPACE_MEMBERSHIPS : authorizes
  WORKSPACES ||--o{ CONTACTS : owns
  CONTACTS ||--o{ APPOINTMENTS : has
  CONTACTS ||--o{ OPPORTUNITIES : relates_to
  CONTACTS ||--o{ ACTIVITIES : has
  OPPORTUNITIES ||--o{ PIPELINE_ENTRIES : participates
  PIPELINES ||--o{ PIPELINE_STAGES : defines
  PIPELINES ||--o{ PIPELINE_ENTRIES : contains
  PIPELINE_STAGES ||--o{ PIPELINE_ENTRIES : current_stage
  CONTACTS ||--o{ TASKS : relates_to
```

Proposed conceptual schema, not production migrations. All tenant-scoped entities require enforced tenant boundaries, appropriate location permissions and tenant-consistent foreign keys. Use database transactions for linked mutations, and audit access and changes as required. Healthcare deployments require approved data isolation, appropriate BAAs and infrastructure configurations; Supabase alone does not establish HIPAA compliance.

## 6. React-to-backend application flow

```mermaid
sequenceDiagram
  actor User
  participant UI as React UI
  participant API as SX API
  participant Domain as Business service
  participant DB as PostgreSQL
  participant Jobs as Durable jobs
  User->>UI: Create inquiry
  UI->>API: Validated request
  API->>API: Authenticate and authorize
  API->>Domain: Execute permitted operation
  Domain->>DB: Transaction: record, activity, event
  DB-->>Domain: Committed result
  Domain-->>API: Result
  API-->>UI: Response
  UI->>UI: Invalidate relevant query cache
  Jobs->>DB: Process durable event
  Jobs->>Jobs: Execute approved follow-up
```

Frontend validation improves usability; server-side validation and authorization are mandatory. Use PostgreSQL RLS in addition to appropriate service-layer permission checks. Do not expose privileged credentials or unrestricted provider tokens in browser code. Clear sensitive cache on sign-out or workspace changes; avoid persistent PHI caches unless explicitly approved.

### Illustrative React hooks

```tsx
// features/records/hooks/useRecords.ts
import { useQuery } from '@tanstack/react-query';
import { sxApi } from '@/services/api';

export function useRecords(
  workspaceId: string,
  objectType: string,
  filters: Record<string, unknown>
) {
  return useQuery({
    queryKey: ['records', workspaceId, objectType, filters],
    queryFn: () => sxApi.records.list({ workspaceId, objectType, filters }),
    enabled: Boolean(workspaceId),
  });
}
```

```tsx
// features/records/pages/RecordListPage.tsx
export function RecordListPage({ workspaceId, objectType }: RecordListPageProps) {
  const { data, isPending, error } = useRecords(workspaceId, objectType, {});
  if (isPending) return <RecordTableSkeleton />;
  if (error) return <RecordErrorState error={error} />;
  return (
    <RecordTable
      records={data?.records ?? []}
      columns={data?.columns ?? []}
      objectType={objectType}
    />
  );
}
```

These snippets illustrate component boundaries only. API client, props, authentication, validated filter operators, pagination, request cancellation, cache scope and errors need implementation and testing. Never trust workspace IDs supplied by the client without checking memberships and permissions.

## 7. White-label implementation

No mandatory SX branding appears in customer workspaces. The corporate SX brand is reserved for marketing, partner operations and SX Control. Required legal and privacy disclosures still apply. Theme configuration must not require changing shared React code.

```ts
const workspaceConfig = {
  id: 'wfd-connect',
  name: 'WFD Connect',
  industry: 'dental',
  branding: {
    logoUrl: '/branding/wfd/logo.svg',
    primaryColor: '#18383F',
    accentColor: '#438F99',
    backgroundColor: '#F1F5F5',
    fontFamily: 'Inter',
  },
  terminology: {
    contact: { singular: 'Patient', plural: 'Patients' },
    booking: { singular: 'Appointment', plural: 'Appointments' },
  },
  enabledModules: [
    'records', 'appointments', 'communications', 'voice',
    'smile-studio', 'growth', 'insights',
  ],
  whiteLabel: true,
};
```

Example configuration only. Server-side permissions and entitlements remain authoritative.

| Token level | Example | Purpose |
|---|---|---|
| Primitive | color-neutral-900 | Foundational value |
| Semantic | color-text-primary | Interface meaning |
| Component | button-primary-background | Specific appearance |
| Workspace | brand-primary | Customer identity |
| Industry | appointment-status-confirmed | Industry semantics |

Map actual Untitled UI tokens to SX semantic variables, validate accessible contrast, preserve focus indicators, and support loading, empty, error, disabled, selected, read-only and restricted states. Custom domain, logos, fonts, login, communications and terminology require approved configuration. Do not use arbitrary customer-provided CSS or executable content without security review.

| Workspace example | Entity | Example navigation | Proposed primary color |
|---|---|---|---|
| WFD Connect | Patients | Overview, Patients, Schedule, Inbox | #18383F |
| El Padrino | Clients | Overview, Clients, Bookings, Barbers | #40382D |
| Form Athletics (fictional) | Members | Overview, Members, Classes, Training | #415934 |
| The Goodstay (fictional) | Guests | Overview, Guests, Reservations, Services | #795741 |

## 8. Industry template architecture

```mermaid
flowchart TD
  A[SX Core CRM] --> B[Shared records, views, tasks, pipelines]
  A --> C[Shared capabilities: voice, growth, media, automation, insights, meter]
  B --> D[Industry extensions]
  C --> D
  D --> E[Dental]
  D --> F[Medical]
  D --> G[Hospitality]
  D --> H[Social]
  D --> I[Fitness]
  E --> J[WFD Connect customer configuration]
```

| Feature | Shared core | Dental extension |
|---|---|---|
| Contacts, records, tables | Yes | Terminology and fields |
| Pipelines, tasks, notes | Yes | Dental process templates |
| Communications | Yes | Healthcare consent and privacy |
| Calendar and scheduling UI | Yes | Eaglesoft integration |
| AI receptionist infrastructure | Yes | Practice-specific approved rules |
| Media library | Yes | Protected patient media controls |
| Eaglesoft synchronization | No | Yes |
| Dental insurance verification | No | Yes |
| Smile Studio | Shared AI/media infrastructure | Dental generation workflow |
| Dental production analytics | Shared reporting infrastructure | Dental metric definitions |

One shared source foundation, not separate repositories per client. Healthcare environments may require independently isolated deployments and data stores.

## 9. Proposed repository structure

```text
sx/
├── apps/
│   ├── workspace/src/{app,routes,layouts,providers}/
│   ├── sx-control/
│   └── marketing/
├── packages/
│   ├── ui/{buttons,inputs,tables,navigation,dialogs,feedback}/
│   ├── design-tokens/
│   ├── theming/
│   ├── core-crm/
│   ├── records/
│   ├── pipelines/
│   ├── scheduling/
│   ├── permissions/
│   ├── communications/
│   ├── intelligence/
│   ├── automation/
│   ├── analytics/
│   ├── integrations/
│   ├── media/
│   └── billing/
├── industries/
│   ├── dental/{definitions,workflows,components,integrations}/
│   ├── medical/
│   ├── hospitality/
│   ├── social/
│   └── fitness/
├── services/{api,workers,webhooks}/
├── supabase/{migrations,functions,tests}/
├── tests/e2e/
└── docs/{strategy,design-system,requirements,architecture,implementation}/
```

Use pnpm workspaces if appropriate; introduce Turborepo when justified. Start with a modular architecture rather than independent microservices for every package. Keep infrastructure and source in SX-controlled accounts, with synthetic fixtures in development.

## 10. WFD Connect — Reference implementation

WFD is the founding reference implementation for SX Dental, across Creekside, Research Forest and West University. The objective is to replace the required front-office functionality of Dental Intelligence, BiteBot and Mango while retaining Eaglesoft as the clinical source of truth. A central production workspace is the conditional 90-day target, not a guarantee of full vendor retirement.

### Data ownership

| Entity | Authoritative system |
|---|---|
| Clinical patient records | Eaglesoft |
| Clinical treatment information | Eaglesoft |
| Official clinical appointment schedule | Eaglesoft |
| Marketing inquiries | SX |
| Acquisition pipeline | SX |
| Follow-up tasks | SX |
| Call history | Authorized telephone infrastructure + SX |
| Smile Studio media | Approved SX media environment |
| Advertising expenditure | Advertising platform |
| Insurance eligibility response | Approved insurance service |
| Payment transaction | Payment processor |
| Workspace configuration | SX |
| Technology expenses and usage | SX |

For appointment writes, use an authorized Eaglesoft integration and confirm the result before displaying a successful booking. Show pending, failed or stale statuses honestly. Do not create a competing clinical source of truth.

### Integration requirements

| Requirement | Purpose |
|---|---|
| Source record identifier | Prevent duplication |
| Synchronization status | Show confirmed, pending, failed or stale |
| Last synchronized timestamp | Indicate freshness |
| Authorized field mapping | Limit exchanged data |
| Retry and reconciliation | Recover failures |
| Conflict handling | Preserve authoritative data |
| Audit history | Document operations |
| Connection health | Detect interruptions |
| Secure credentials | Protect provider access |

Use approved providers and contracts for PMS, voice, SMS/email, insurance, payments and AI generation. Validate capability-level API access, licensing, security, pricing, rate limits and failure behavior before production. No live patient data during unapproved demonstrations. Clinical workflows, insurance, payment reconciliation, call recording and media retention require separate validation and acceptance.

## 11. Sixth

Sixth (the contextual AI capability, formerly "SX Intelligence") is embedded in workflows, not just an isolated chatbot.

| Intelligence area | Function |
|---|---|
| Record Intelligence | Summaries and suggested follow-ups |
| Conversation Intelligence | Call intent, summaries and missed opportunities |
| Workflow Intelligence | Recommended automations |
| Business Intelligence | Explanations of operational trends |
| Cost Intelligence | Technology expenditure and utilization insights |
| Specialized Intelligence | Industry-specific engines such as Smile Studio |

Route AI through an approved server-side gateway for provider selection, permissions, permitted data, model configuration, usage limits and audit events. Mark generated content as such. Use deterministic validation and human oversight for sensitive actions, appointments, payments and patient data. Do not allow AI to independently diagnose or promise clinical outcomes. Enforce usage budgets in application logic, not by relying on AI instructions.

## 12. Development sequence and 90-day target

The full SX master development sequence remains: (1) Brand Identity, (2) Visual Language, (3) SX Core Design System, (4) Application Experience, (5) Product Requirements, (6) Engineering Handoff. This specification expands stages 4–6 and informs the component requirements in stage 3.

| Epic | Deliverables | Target window |
|---|---|---|
| E01 Design foundation | Branding, tokens, Untitled UI components | Weeks 1–2 |
| E02 Application foundation | React shell, auth, workspace configuration | Weeks 1–3 |
| E03 CRM engine | Records, attributes, relationships, detail pages | Weeks 2–5 |
| E04 Business processes | Tables, saved views, Kanban, pipelines | Weeks 3–6 |
| E05 Workflow engine | Tasks, events, automation, notifications | Weeks 4–8 |
| E06 Dental connectivity | Eaglesoft, scheduling, communications, analytics | Weeks 2–12 |
| E07 Intelligent services | Voice, Smile Studio, AI summaries | Weeks 4–11 |
| E08 Production readiness | Security, migration, testing, training | Weeks 10–13 |

```mermaid
gantt
  title Illustrative 90-day delivery (relative week windows; dates are placeholders)
  dateFormat YYYY-MM-DD
  axisFormat %b %d
  section Foundation
  Design system :2027-01-04, 14d
  App architecture :2027-01-04, 21d
  Records :2027-01-11, 28d
  Views and pipelines :2027-01-18, 28d
  Tasks and automation :2027-01-25, 35d
  section Integrations
  Dental connectivity :2027-01-11, 77d
  Voice and Smile Studio :2027-01-25, 56d
  section Experience and release
  30-day demo :2027-02-01, 30d
  Testing and launch :2027-03-08, 27d
```

The Gantt uses illustrative dates solely to visualize relative workstreams, not agreed kickoff dates. Run the complimentary 30-day demo concurrently with development after the demo is usable, using synthetic data and approved aggregate information. Paid consulting and separately scoped implementation may run during development under the WFD proposal. Do not discontinue existing vendors until the replacement passes acceptance and contractual requirements.

### SX Core V0.1 checklist

- [ ] React + TypeScript application
- [ ] Untitled UI React components
- [ ] Semantic design tokens
- [ ] Light and dark themes
- [ ] Customer branding provider
- [ ] Responsive sidebar navigation
- [ ] Workspace context and location selector
- [ ] Authentication and permission-aware navigation
- [ ] PostgreSQL contact schema
- [ ] Create and edit record forms
- [ ] Searchable data table
- [ ] Record detail page
- [ ] Notes and tasks
- [ ] Activity timeline
- [ ] Configurable acquisition stages
- [ ] Pipeline entries and Kanban board
- [ ] Saved views, filters and sorting
- [ ] WFD-branded workspace
- [ ] Dental terminology and three-location demonstration
- [ ] Synthetic patient records
- [ ] End-to-end new patient acquisition workflow

### Acceptance and release gates

1. Authenticate into a branded workspace, with only authorized records visible.
2. Create a synthetic inquiry, assign a task, move its pipeline stage and review activity history; reload and verify persistence.
3. Configure a second industry without duplicating core CRM components.
4. Reject unauthorized cross-workspace and cross-location reads/writes, including forged requests.
5. Verify loading, empty, error, read-only and accessibility states.
6. Test external sync failures, retries, duplicate prevention, reconciliation and recovery before connecting production systems.
7. Approve production security, vendor agreements, data migration, backups, staff training and rollback procedures before live-data deployment or vendor retirement.

## 13. External engineering build brief

Use this section as the initial instruction alongside the master PRD.

**Objective:** Develop SX Core as an independently implemented, intelligent, white-label, industry-specific business experience platform. Use Attio's publicly documented CRM concepts as a functional reference, Untitled UI as visual component foundation, React and TypeScript for the application, and WFD Connect as the founding reference implementation. Do not copy proprietary Attio source, branding or restricted assets; do not require Attio at runtime.

**Architecture:** One reusable application foundation; modular industry extensions; white-label by default; separation of UI and persistent server data; backend and database authorization; configurable metadata; relational critical data; replaceable adapters; no privileged API keys in frontend; accessible and testable components.

**Initial application:** Responsive app shell, sidebar, workspace and location context, global search foundation, user settings, branding, permission-aware navigation. Implement predefined objects and attributes, CRUD/archive, relationships, records tables, filtering/sorting/pagination, detail pages, notes, tasks, activity history, pipeline stages and entries, Kanban and saved views.

**Design:** Reuse Untitled UI React components when suitable; establish semantic tokens for customer themes; document all states and responsive behavior. Do not hardcode corporate SX branding in customer-facing applications.

**WFD configuration:** Three locations, dental terminology, patient and inquiry records, appointment-related record types, front-office workflows and synthetic data. Eaglesoft retains clinical authority. No live patient data until approvals are complete.

**Deliverables:** Modular React application; shared UI library; white-label configuration; PostgreSQL migrations; auth/authorization architecture; functional record and pipeline experience; WFD demo workspace; automated tests; architecture and implementation documentation.

**Definition of done:** A real end-to-end workflow persists data and enforces permissions; not merely a static prototype. Validate another industry configuration. Then extend with communications, voice AI, Smile Studio, advertising, intelligence, metering, approved clinical integrations and SX Control.

## 14. Official resources

These are the public references identified in the preceding architecture discussion. Verify current documentation, licensing and supported capabilities at implementation time.

- [Attio data model](https://attio.com/help/reference/attio-101/attios-data-model/understanding-attio-data-model)
- [Attio Academy](https://attio.com/help/academy)
- [Attio developer platform](https://attio.com/platform/developers)
- [Untitled UI React introduction](https://www.untitledui.com/react/docs/introduction)
- [Untitled UI React components](https://www.untitledui.com/react/components)
- [React](https://react.dev/)
- [TanStack Table quick start](https://tanstack.com/table/latest/docs/framework/react/quick-start)
- [TanStack Query](https://tanstack.com/query/latest)
- [Supabase](https://supabase.com/docs)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase HIPAA project requirements](https://supabase.com/docs/guides/platform/hipaa-projects)

## 15. Source-of-truth documentation additions

| ID | Specification |
|---|---|
| SX-07.01 | CRM Functional Architecture |
| SX-07.02 | Record Management |
| SX-07.03 | Pipelines & Views |
| SX-07.04 | Workflow Automation |
| SX-07.05 | React Application Architecture |
| SX-07.06 | Database Architecture |
| SX-07.07 | Industry Template Architecture |
| SX-07.08 | Intelligence Architecture |
| SX-07.09 | WFD Reference Implementation |
| SX-07.10 | Development & Acceptance Plan |

## 16. Open decisions and constraints

- Approve SX brand identity, component styling and exact Untitled UI mapping/licensing.
- Validate backend deployment architecture, package versions and security policies with the technical lead.
- Obtain commercial access and quotes for Eaglesoft and other specialized integrations.
- Confirm healthcare hosting, BAA coverage, recording consent, data retention, patient privacy and operational continuity requirements.
- Confirm implementation staffing and funding against the 90-day target.
- Establish authoritative source mappings, reconciliation and migration acceptance before vendor cancellation.
- Review Attio terms before any integration; public reference research is not permission to use its proprietary services to build a competing commercial product.

The specification is a proposed engineering baseline. It has not been implemented or tested and does not represent a commitment to complete vendor replacement in 90 days. The React snippets and diagrams are illustrative; the actual code, schema and deployment must be validated.

**Attio informs functional excellence. Untitled UI establishes the component foundation. React delivers the interactive experience. Supabase provides the proposed data infrastructure. WFD Connect validates SX against a real-world business problem.**

**Our technology. Your identity.**
