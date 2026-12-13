---
name: wfd-dental-workflows
description: >-
  Dental front-office domain authority for WFD Connect / SX Core. Load whenever
  work touches Eaglesoft data, appointments/bookings, patient vs. inquiry
  identity, record matching/merging, or any UI that could imply a clinical fact
  (confirmed appointment, verified patient, insurance eligibility). Enforces:
  Eaglesoft is source of truth, inquiry != patient != appointment, no auto-merge,
  "unknown != zero".
allowed-tools: [Read, Grep, Glob]
license: Proprietary — The Ward HQ / SX. Internal use only.
compatibility: >-
  WFD Connect repo (React 18 + TS + Vite). Domain lives in src/lib/types.ts,
  src/lib/store.ts, src/lib/actions.ts, src/lib/selectors.ts, src/lib/seed.ts.
  Synthetic data only; no real PHI and no live Eaglesoft connection in this repo.
metadata:
  skill-id: WARD-SKILL-DENTAL-001
  author: The Ward HQ
  version: "0.1.0"
  provenance: first-party
  priority: P0
  scope: industry
  owner-role: Solutions Architect (with Risk & Security for PHI gates)
  status: REVIEW
  runtime-authorization: not-granted
  references:
    - "SX-master-product-requirements-v1.md (WFD-02, WFD-03)"
    - "Ward-HQ...-source-of-truth-v1.md (Healthcare overlay; WFD schedule outage)"
    - "openspec/config.yaml (source-of-truth rules)"
---

# wfd-dental-workflows

## Purpose
Encode the dental front-office rules that no marketplace skill can know, so that
every feature touching patients, inquiries, appointments and Eaglesoft is built
and reviewed against the same non-negotiable truths. This is the domain
authority for the `patients`, `schedule`, inquiry and pipeline surfaces.

## When to use
- Building or reviewing: new inquiry, duplicate review, record detail, pipeline
  stage changes, schedule/booking UI, Eaglesoft adapter contracts.
- Any copy, badge, or state that could read as a clinical/scheduling fact
  ("confirmed", "booked", "patient", "eligible", "verified").
- Designing record matching, linking, or merge flows.

## When NOT to use
- Pure branding/theming work → `sx-white-label-builder`.
- Cross-tenant/location isolation and backend auth → `sx-tenant-security`.
- Adapter transport mechanics (signatures, idempotency, replay) →
  `sx-integration-engineer` (this skill owns the *meaning* of the data, not the wire).

## Non-negotiable rules
1. **Eaglesoft is the clinical and official appointment source of truth.** Never
   render pending/external/aspirational state (a requested booking, an in-flight
   sync, an initiated payment) with language or styling that reads as
   confirmed/complete. A booking is "Requested" or "Pending" until Eaglesoft
   confirms it; only an Eaglesoft-confirmed record may say "Confirmed".
2. **Inquiry != patient != appointment != conversation.** They are distinct,
   linkable entities. Creating or editing one must never silently create a
   clinical patient. A lead/inquiry is a `Contact` of type `lead/inquiry`, not a
   verified clinical patient.
3. **No auto-merge, ever.** A duplicate/identity match is a *suggestion* requiring
   authorized human review. Record provenance (`Provenance`) and confidence on
   every match; show both candidates; make "not a match" a first-class outcome.
4. **"unknown != zero."** Absent data (consent, insurance, last visit, source) is
   shown as unknown with freshness, never defaulted to 0, "none", or opt-in.
   Unknown SMS/email consent is never treated as consent to contact.
5. **No clinical claims.** The product never states diagnosis, treatment
   necessity, insurance eligibility, or availability as fact. SX Intelligence
   output here is advisory, labeled, and reviewable (no invented availability).
6. **PHI stays out of unapproved contexts.** No patient data in logs, telemetry,
   demo fixtures, analytics, ad pixels, or marketplace/agent runtimes. This repo
   uses synthetic data only; keep it that way.

## Inputs required
- The surface/feature under change and which entities it reads or writes.
- Whether any value shown originates from Eaglesoft, an inquiry, or a user guess.
- Data classification of each field (operational metadata vs. PHI).

## Procedure
1. **Classify every entity** the change touches as inquiry, patient, appointment,
   or conversation. If a single object conflates two, split it.
2. **Trace each displayed value to a source** and attach provenance + freshness
   (see `selectors.ts` / `latestSync`). Mark anything not sourced as unknown.
3. **Guard confirmation language.** Grep the diff for `confirmed|booked|verified
   |eligible|complete`; confirm each is backed by an authoritative Eaglesoft
   record, else downgrade to pending/requested/unknown with a `StaleBanner`/
   `SyncChip`.
4. **For matching/merge:** present candidates with confidence, require an explicit
   authorized action, log the decision as `Activity`, and never mutate the
   clinical patient. Keep "not a match" reversible.
5. **For schedule/outage:** on degraded Eaglesoft, show last-sync timestamp,
   pending requests, and a manual fallback — never a fake confirmation.
6. **State coverage:** ensure loading / empty / stale / error / permission-denied
   are all handled on the surface (reuse `components/ui/states.tsx`).

## Outputs / deliverables
- A reviewed diff or design where every clinical/scheduling fact is source-backed.
- A short note listing each entity touched, its source, and any downgraded copy.

## Acceptance self-check
- [ ] No pending/external booking is labeled confirmed anywhere in the change.
- [ ] No flow auto-creates or auto-merges a clinical patient; matches require
      authorized review and are logged.
- [ ] Every unknown value shows as unknown (with freshness), never as zero/opt-in.
- [ ] No diagnosis/eligibility/availability stated as fact; AI output is labeled
      advisory.
- [ ] No PHI introduced into logs, fixtures, telemetry, or demo data.
- [ ] Loading / empty / stale / error / permission-denied states present.

If any box fails: **stop and fix before handoff.**

## Permission ceiling
| Read | Write | Shell | Network | Secrets/env | Production | Deploy |
|---|---|---|---|---|---|---|
| A | R | D | D | D | D | D |

Read is limited to the assigned repo/artifacts. Writes only to task branch paths
and never to real patient data. No network (no live Eaglesoft from this skill).

## Provenance & governance
First-party; status **REVIEW**. Runtime authorization **not granted**: healthcare
scope requires qualified specialist + Risk & Security sign-off (WARD-SOP-001 G2),
sandbox (G3) and independent QA (G6) before any promotion. Re-review on any
change to Eaglesoft contracts or the source-of-truth rules.

## References
- PRD: WFD-02 (inquiry pipeline), WFD-03 (Eaglesoft).
- Source-of-truth: Healthcare overlay; WFD schedule outage.
- Code: `src/lib/types.ts`, `store.ts`, `actions.ts`, `selectors.ts`,
  `components/ui/states.tsx`.
