---
type: policy
title: California RCFE Regulatory & Compliance Guardrails
description: Mandatory legal constraints encoded directly into backend logic governing unlicensed facility blocking, Medi-Cal ALW zero-fee enforcement, and SB 875 referral disclosures.
status: active
updated: 2026-12-07
tags:
  - policy
  - compliance
  - legal
  - sb-875
  - anti-kickback
provenance:
  source: California Health & Safety Code § 1569.47, SB 875, Federal Anti-Kickback Statute (42 U.S.C. § 1320a-7b)
  verified_by: packages/shared/src/normalize.ts
trust:
  level: authoritative
  stale_after: 2027-06-07
---

# California RCFE Regulatory & Compliance Guardrails

Monetizing senior care referrals in California carries strict statutory obligations. AgentRCFECatalog encodes these rules directly as deterministic backend invariants rather than manual policy checklists.

## Rule 1: Strict Block on Non-Licensed Facilities (CA H&S Code § 1569.47)

- **Law:** Referring any person for compensation to an unlicensed, non-exempt RCFE is a misdemeanor under California Health & Safety Code § 1569.47.
- **Enforcement in Code:** `isPaidLeadRoutingEligible()` in `packages/shared/src/normalize.ts` returns `false` for every status other than `Licensed` (`Pending`, `Probation`, `Closed`, `Unlicensed`, `Unknown`).
- **Operational Impact:** Daily statewide CDSS CSV diffs ensure license revocations, closures, and probation transitions flip `can_route_paid_leads` to `false` automatically and record a `status_changed` audit event in `facility_change_events`.

## Rule 2: Zero Referral Fees on Medi-Cal / ALW Placements (Federal Anti-Kickback)

- **Law:** Charging placement or tour referral fees for federally funded Medi-Cal / Assisted Living Waiver (ALW) placements risks violating federal Anti-Kickback statutes.
- **Enforcement in Code:** `isPaidLeadRoutingEligible()` returns `false` whenever `accepts_alw_medi_cal === true`. All 1,221 physical DHCS ALW roster rows (including multi-home shared NPIs) are preserved so no ALW home is silently dropped.
- **Operational Impact:** Medi-Cal ALW search and filtering remain 100% free as a high-trust public utility.

## Rule 3: Referral Agency Licensure & SB 875 Disclosures (Phase 4 Gate)

- **Law:** Compensated RCFE referral agencies must comply with California referral agency licensing, written facility contracts, basic care/budget suitability screening, and mandatory pre-referral disclosures.
- **Required Phase 4 Enforcement:** Before any `request_pricing_and_tour` MCP or WebMCP tool transmits family contact information to an operator, the workflow must present and persist an immutable timestamped log of explicit user acknowledgment covering:
  1. Compensation / referral-fee disclosure
  2. Privacy terms and data recipients
  3. Stop-contact / opt-out rights

## Related Documents

- [California RCFE Licensing & Citations](./california-rcfe-licensing.md)
- [Medi-Cal Assisted Living Waiver (ALW)](./medi-cal-alw-program.md)
- [Monetization Model](../product/monetization-model.md)
- [Canonical Facility Schema](../data/canonical-facility-schema.md)
