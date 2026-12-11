# WFD Connect — Design Alignment Brief (High-Fidelity)

**Version:** 1.0 · **Date:** Dec 11, 2026 · **Status:** Agreed design baseline for high-fidelity build
**Parents:** WFD-PRD-001 (critical feature requirements), WFD-UX-001 (journeys & task flows), SX-07 (functional architecture)
**Figma file:** RyIQVOVZeIV6G7twVr1fR8 ("The Ward SX")

## Locked decisions (confirmed with stakeholder)
1. **Brand / color:** SX plum design system (NOT WFD teal). WFD Connect rendered in SX plum language.
2. **Theme mode:** Dark-first; light as a follow-up.
3. **First high-fidelity batch:** P0 vertical slice — S01 Login, S02 Location select, S03 Home, S04 Patient directory, S05 Inquiry form + duplicate review, S06 Record detail, S07 Acquisition pipeline, S08 Tasks/notes/activity.
4. **Record detail pattern:** Both drawer (quick triage) and full page (deep work).
5. **Pipeline stages:** New inquiry -> Attempted contact -> Contacted -> Consultation booked -> Attended -> Treatment decision -> Closed. Plus explicit outcomes: closed-lost, declined, canceled/no-show. (WFD to validate terminology.)

## Product framing
White-label, WFD-branded front-office operating workspace across 3 locations (Creekside, Research Forest, West University). Powered by SX Core. Eaglesoft = clinical + official appointment source of truth; SX never claims a booking/attendance real until Eaglesoft confirms. 90-day goal: replace front-office functionality of Dental Intelligence, BiteBot, Mango (not clinical charting).

## Roles
Front office · Office manager · Leadership · Clinician/Treatment coordinator · Marketing/The Ward · Workspace admin · SX support · (Prospective patient on public surface).

## Information architecture
Home · Patients (directory + acquisition pipeline) · Schedule · Inbox (Messages + Calls) · Smile Studio · Growth · Performance · Insurance & Payments (gated) · Settings · Usage & Billing · Support.
One location context; permission/module-aware nav; global search returns only authorized records; record detail as drawer or full page.

## Non-negotiable UX principles
- Work queues before dashboards; every metric links to an authorized action.
- Inquiry / patient / appointment / conversation are distinct but linked; no auto-create of clinical patient, no auto-merge.
- One location context; always show office labels where ambiguous.
- Show source, freshness, confidence; "unknown != zero"; never show pending external work as complete.
- Human fallback for failed integrations, uncertain AI, urgent requests, denied access.
- Full state coverage: loading / empty / stale / error / permission-denied / pending / conflict / success. Keyboard + screen-reader + contrast; never rely on drag/hover/color alone.
- AI (SX Intelligence) is labeled, reviewable, advisory. No diagnosis, no invented availability.

## Data authority (source of truth)
Eaglesoft: clinical identity/chart/schedule. SX: inquiries, tasks, acquisition process, operational history. Providers: calls, messages, media, ad spend, eligibility/payment (reference + reconciliation only).

## Screen batch (this build) -> task flows
| Screen | Task flow | Key states |
|---|---|---|
| S01 Login / MFA | TF01 | invalid, locked, revoked, recovery |
| S02 Location selector | TF01 | single, multiple, none |
| S03 Home / daily queue | TF01 | loading, empty, stale, unavailable |
| S04 Patient/inquiry directory | TF02 | filters, pagination, no results |
| S05 Inquiry form + duplicate review | TF02 | validation, matches, save error |
| S06 Record detail (drawer + full) | TF02/03 | read-only, pending sync, archive |
| S07 Acquisition pipeline (Kanban) | TF03 | empty column, conflict, restricted |
| S08 Tasks / notes / activity | TF03 | overdue, reassigned, failed save |

## Design system anchors (reuse)
Dark palette: canvas #0F0F10, surface #171719, elev #202024, line #2B2B30, text #F5F5F2 / #9E9EA6 / #68686F, plum #734959, plumBright #CB93A6, plumDim #2A1D23, green #4FB783, amber #E7A944, red #E56A52. Components: SX Button/Input/Badge/Avatar/Toggle/Checkbox/Card. Tokens in SX Color (Light/Dark), Spacing, Radius. Fonts: Space Grotesk (headings), Inter (UI), Space Mono (labels), Bricolage Grotesque ExtraBold (logotype).

## Parked (engineering/commercial; not design-blocking)
Eaglesoft version/connector coverage; telephony provider & porting; insurance/payment scope; vendor renewal/retirement timing; BAAs/hosting. These gate production, not design exploration.

## Existing seeds
Dark L1 (61:2) -> Directory. Dark L2 (62:2) -> Record detail. Dark L3 (63:2) -> Home. Light SX Core Patients (59:2) kept as reference.
