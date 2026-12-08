---
type: concept
title: Medi-Cal Assisted Living Waiver (ALW) Program
description: How DHCS Assisted Living Waiver participation is ingested, matched from 10-digit NPIs to 9-digit CDSS Facility Numbers, and protected under zero-fee rules.
status: active
updated: 2026-12-07
tags:
  - domain
  - medi-cal
  - alw
  - dhcs
  - anti-kickback
provenance:
  source: California DHCS GIS Data Hub (c9b6f8ecdd194f46be0ea41d46b875c3)
  verified_by: live-sync-run-1
trust:
  level: authoritative
  stale_after: 2027-03-07
---

# Medi-Cal Assisted Living Waiver (ALW) Program

## Overview

The California Department of Health Care Services (DHCS) operates the **Assisted Living Waiver (ALW)** across participating California counties, enabling eligible Medi-Cal seniors to receive assisted living care in participating RCFEs (and Adult Residential Facilities / publicly subsidized housing) rather than skilled nursing facilities.

## Authoritative Data Source & Matching Logic

DHCS publishes participating facilities via the DHCS GIS Data Hub CSV (`1,221` distinct physical locations verified in Phase 1). Two critical structural facts govern ingestion in `packages/pipeline/src/dhcs/`:

1. **Identifier Mismatch:** DHCS's `Number` column is a **10-digit NPI** (National Provider Identifier), **not** a 9-digit CDSS Facility Number.
2. **Shared Organizational NPIs:** A single operator entity can hold up to **14 distinct physical ALW homes under one NPI** (84 duplicate NPIs observed in live data). Therefore `dhcs_alw_rosters` is uniquely keyed by a composite `roster_key = sha256(npi | address_normalized | zip | business_name)`.

Matching to `facilities` runs in priority order with deterministic tie-breaking `(statusPriority DESC, cdss_facility_number ASC)`:

1. Exact `(address_normalized, zip)` — confidence `0.98` (`1,057` live matches)
2. Fallback `(phone_normalized, zip)` — confidence `0.85` (`42` live matches)
3. `unmatched` — confidence `0.00` (`122` rows, primarily non-RCFE ARFs and subsidized housing)

Matched RCFEs have `facilities.accepts_alw_medi_cal = true` set, log `alw_changed` in `facility_change_events`, and inherit DHCS's official `Latitude`/`Longitude` into PostGIS at **\$0** whenever coordinates are missing.

## Statutory Public-Utility Policy

Under [Compliance Guardrails](./compliance-guardrails.md), **zero placement or tour referral fees** may ever be charged on Medi-Cal / ALW placements. ALW filtering remains a 100% free, high-trust public utility.

## Related Documents

- [Compliance Guardrails](./compliance-guardrails.md)
- [Database Schema](../data/database-schema.md)
- [Ingestion Pipeline](../data/ingestion-pipeline.md)
