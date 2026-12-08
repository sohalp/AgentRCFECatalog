---
type: concept
title: California RCFE Licensing, Classifications & Citations
description: Regulatory definitions for California Residential Care Facilities for the Elderly (RCFEs) overseen by CDSS CCLD under Title 22 CCR and Health & Safety Code § 1569.
status: active
updated: 2026-12-07
tags:
  - domain
  - cdss
  - ccld
  - title-22
  - rcfe
provenance:
  source: California CDSS Community Care Licensing Division (ccld.dss.ca.gov) & Title 22 CCR Div. 6 Ch. 8
  verified_by: cdss-live-dataset-analysis
trust:
  level: authoritative
  stale_after: 2027-06-07
---

# California RCFE Licensing, Classifications & Citations

## Regulatory Authority

California Residential Care Facilities for the Elderly (RCFEs) are non-medical residential senior care homes licensed and inspected by the **Community Care Licensing Division (CCLD)** of the **California Department of Social Services (CDSS)** under:

- **California Code of Regulations, Title 22, Division 6, Chapter 8 (§§ 87100–87795)**
- **California Health & Safety Code, Chapter 3.2 (§§ 1569 et seq.)**

Every facility is uniquely identified by a **9-digit CDSS Facility Number** (e.g., `312700311`), which maps directly to its official public detail page:
`https://www.ccld.dss.ca.gov/carefacilitysearch/FacDetail/{cdss_facility_number}`.

## Facility Classifications in AgentRCFECatalog

Computed deterministically in `packages/shared/src/normalize.ts`:

| Classification Code | Criteria |
| --- | --- |
| `RCFE_SMALL_BOARD_AND_CARE` | Residential Care Elderly with licensed capacity `1–6` beds (neighborhood residential homes). |
| `RCFE_ASSISTED_LIVING` | Residential Care Elderly with licensed capacity `> 6` beds (or unspecified capacity). |
| `RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY` | Facilities categorized by CDSS as Continuing Care Retirement Communities (CCRCs). |

## License Statuses Retained

All statuses from CDSS are ingested and retained (never hard-deleted) so agents can answer historical/verification questions accurately and detect status transitions:

- `Licensed` — Actively licensed to operate (the **only** status eligible for paid referrals; see [Compliance Guardrails](./compliance-guardrails.md)).
- `Probation` — Operating under CDSS probation conditions (`ON PROBATION` in raw CSV).
- `Pending` — License application in progress; not yet actively licensed.
- `Closed` — Facility license closed or surrendered.
- `Unlicensed` / `Unknown` — Flagged or unrecognized licensing states.

## Citation Severity & Deterministic Summaries

- **Type A Citation:** An **immediate** health, safety, or personal rights risk to residents.
- **Type B Citation:** An **indirect** or potential health, safety, or personal rights risk if not corrected.
- **POC Date:** Plan of Correction target/completion date recorded by CDSS.

Rather than generating LLM summaries (which risk hallucinating deficiency details), `packages/shared/src/title22.ts` maps CDSS `Citation Numbers` deterministically against a 60+ section lookup covering the highest-frequency Title 22 CCR (`87xxx`, `80087`) and Health & Safety Code (`1569.xxx`) regulations, appending exact POC dates and the direct CDSS `FacDetail` provenance link.

## Related Documents

- [Compliance Guardrails](./compliance-guardrails.md)
- [Canonical Facility Schema](../data/canonical-facility-schema.md)
- [Ingestion Pipeline](../data/ingestion-pipeline.md)
