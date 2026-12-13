---
name: ward-brand-governance
description: >-
  Customer-facing brand integrity authority. Load whenever producing or reviewing
  anything a customer's end users will see (UI, email, SMS, PDFs, media, error
  pages, meta tags). Enforces: the customer's brand is primary; no SX / WFD / Ward
  self-attribution on customer surfaces except contractually required disclosures;
  visual and voice consistency with the customer's guidelines.
allowed-tools: [Read, Grep, Glob]
license: Proprietary — The Ward HQ / SX. Internal use only.
compatibility: >-
  Any customer-facing output of SX Core. In this repo: src/components/ui/Logo.tsx
  (incl. PoweredBy, which returns null for the SX house brand), brand copy in
  src/lib/brand.tsx, and any generated email/SMS/media/meta content.
metadata:
  skill-id: WARD-SKILL-BRANDGOV-001
  author: The Ward HQ
  version: "0.1.0"
  provenance: first-party
  priority: P1
  scope: global
  owner-role: Experience
  status: REVIEW
  runtime-authorization: not-granted
  references:
    - "Ward-HQ...-source-of-truth-v1.md (white-label by default; Purpose)"
    - "proprietary-skill-backlog.json (ward-brand-governance acceptance)"
---

# ward-brand-governance

## Purpose
Protect the white-label promise at the surface a customer's own patients/clients
see. `sx-white-label-builder` makes the product *technically* re-skinnable; this
skill governs whether the *result* is brand-correct and free of SX/Ward
self-promotion. "Customer branding remains white-label by default."

## When to use
- Reviewing or authoring customer-facing UI, transactional email/SMS, generated
  media, PDFs/exports, error/empty states, page titles, favicons, and meta/OG tags.
- Introducing any logo, wordmark, footer, "powered by", watermark, or attribution.
- Writing user-facing copy that must match a customer's voice.

## When NOT to use
- The token/config *mechanism* of branding → `sx-white-label-builder`.
- Internal Ward HQ / SX dashboards and docs (SX branding is expected there).
- Dental clinical meaning → `wfd-dental-workflows`.

## Non-negotiable rules
1. **Customer brand is primary.** On customer surfaces, the customer's name,
   logo, colors and voice lead. SX Core / WFD / The Ward are the platform, not
   the brand on display.
2. **No uninvited self-attribution.** No "Powered by SX", Ward/SX logos,
   watermarks, promotional footers, or SX links on customer-facing output unless
   a signed agreement *requires* a specific disclosure — and then only exactly as
   specified. Default is none. (In code, `PoweredBy` returns null for the house
   brand; customer tenants follow the same default-off rule.)
3. **No crossover attribution.** Never show one customer's brand, name, or
   disclosure on another's surface.
4. **Required legal/compliance disclosures are exempt and mandatory.** Messaging
   opt-out language, recording/consent notices, and similar required text must
   appear per policy and must not be stripped as "attribution."
5. **Consistency with the customer's guidelines.** Logo clear-space, color usage,
   typography, tone and terminology follow the customer's brand guide where one
   is provided; flag conflicts rather than inventing.
6. **No fabricated brand assets or claims.** Don't invent logos, taglines,
   testimonials, certifications, or awards for a customer.

## Inputs required
- Whether the surface is customer-facing or internal.
- The customer's brand guide (if any) and any contractual disclosure requirements.
- Required legal/compliance notices applicable to the channel.

## Procedure
1. **Classify the surface:** customer-facing vs. internal. If customer-facing,
   this skill's rules apply end-to-end.
2. **Scan for self-attribution.** Grep for `SX|Ward|powered by|poweredBy` and any
   SX/Ward logo/link in the output path; remove unless a contract requires it.
3. **Verify customer brand presence & correctness** against the guide (logo,
   color, voice, terminology). Flag, don't invent, on conflict.
4. **Confirm required disclosures are present** for the channel (opt-out,
   recording/consent). Never remove these.
5. **Check isolation:** no other customer's brand/disclosure leaks in.

## Outputs / deliverables
- A reviewed surface plus a short attribution note: self-attribution removed (or
  the contract clause that mandates a retained disclosure), and any brand-guide
  conflicts flagged for human decision.

## Acceptance self-check
- [ ] No SX/WFD/Ward attribution on customer UI **except** contractually required
      disclosures, shown exactly as specified.
- [ ] Required legal/compliance notices (opt-out, recording/consent) present.
- [ ] Customer brand is primary and consistent with its guide; conflicts flagged.
- [ ] No other customer's brand or disclosure appears.
- [ ] No fabricated logos, claims, or testimonials.

If any box fails: **stop and fix before handoff.**

## Permission ceiling
| Read | Write | Shell | Network | Secrets/env | Production | Deploy |
|---|---|---|---|---|---|---|
| A | R | D | D | D | D | D |

## Provenance & governance
First-party; status **REVIEW**; runtime authorization **not granted**. Pairs with
`sx-white-label-builder` on customer-facing work. Re-review when customer brand
guides or disclosure contracts change.

## References
- Source-of-truth: "Customer branding remains white-label by default."
- Backlog acceptance: "No SX attribution on customer UI except required disclosures."
- Code: `src/components/ui/Logo.tsx` (`PoweredBy`), `src/lib/brand.tsx`.
