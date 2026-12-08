---
type: reference
title: Canonical Facility JSON Schema
description: Exact Zod-validated agent-ready JSON contract emitted by @rcfe/shared and @rcfe/db queries.
status: active
updated: 2026-12-07
tags:
  - data
  - schema
  - json
  - zod
  - provenance
provenance:
  source: packages/shared/src/schemas.ts & packages/shared/src/serialize.ts
  verified_by: vitest-suite-and-live-query
trust:
  level: authoritative
  stale_after: 2027-03-07
---

# Canonical Facility JSON Schema

Every agent interface (CLI today; MCP, OpenAPI 3.1, JSON-LD, and Markdown mirrors in Phase 2) serializes facility records through `serializeCanonicalFacility()` and validates against `CanonicalFacilitySchema` (`packages/shared/src/schemas.ts`).

## Contract Example

```json
{
  "cdss_facility_number": "312700311",
  "name": "ABOUTLIFE CARE FACILITY",
  "license_status": "Licensed",
  "license_effective_date": "2018-05-15",
  "closed_date": null,
  "facility_type": "RCFE_SMALL_BOARD_AND_CARE",
  "capacity": 6,
  "accepts_alw_medi_cal": false,
  "can_route_paid_leads": true,
  "licensee": "ABOUTLIFE CARE FACILITY LLC",
  "administrator": "DANU, TATIANA",
  "phone": "(916) 844-8540",
  "regional_office": "59",
  "location": {
    "address": "2705 LUPINE CT",
    "city": "ROCKLIN",
    "county": "PLACER",
    "state": "CA",
    "zip": "95677",
    "lat": 38.794587436512,
    "lng": -121.222469174532
  },
  "compliance_summary_reported": {
    "window_note": "CDSS CCLD rolling multi-year transparency reporting window (typically ~4-5 years)",
    "type_a_citations": 0,
    "type_b_citations": 1,
    "substantiated_complaints": 1,
    "inconclusive_complaints": 0,
    "unsubstantiated_complaints": 0,
    "total_visits": 13,
    "last_visit_date": "2026-04-22",
    "plain_english_notes": [
      "Title 22 CCR § 87224(a) — Eviction Procedures: Lawful notice, documentation, and permissible grounds for resident eviction. (Plan of Correction date: 2025-07-04)"
    ]
  },
  "compliance_summary_3yr_complaints": {
    "complaints_logged": 1,
    "substantiated_allegations": 1,
    "type_a_citations": 0,
    "type_b_citations": 1
  },
  "provenance": {
    "source_url": "https://www.ccld.dss.ca.gov/carefacilitysearch/FacDetail/312700311",
    "dataset_source": "CDSS CCLD Transparency API + DHCS ALW Roster",
    "last_verified_at": "2026-12-07T04:26:16.261Z"
  }
}
```

## Field Guarantees

- **Zero Hallucination:** `plain_english_notes` are deduplicated and generated 100% deterministically from official Title 22 / H&S Code numbers + POC dates.
- **Explicit Window Provenance:** Because CDSS Transparency API totals reflect a rolling ~4–5 year window while individual complaint tuples carry exact dates, both `compliance_summary_reported` and `compliance_summary_3yr_complaints` are exposed explicitly.
- **Compliance Flag:** `can_route_paid_leads` is derived strictly from `license_status === "Licensed" && !accepts_alw_medi_cal`.
- **Phase 3 Extension Hook:** `proprietary_inventory` (`claimed_by_operator`, `available_beds`, `monthly_base_rate_usd`, `care_capabilities`, `inventory_updated_at`) will be added cleanly in Phase 3 without breaking existing Phase 1 consumers.

## Related Documents

- [Database Schema](./database-schema.md)
- [California RCFE Licensing & Citations](../domain/california-rcfe-licensing.md)
- [Compliance Guardrails](../domain/compliance-guardrails.md)
