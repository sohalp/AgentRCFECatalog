---
type: reference
title: Daily Ingestion Pipeline & Verified Upstream Quirks
description: End-to-end mechanics of the CDSS, DHCS ALW, and US Census Batch Geocoder pipelines, schema-drift protection, and real-world data edge cases.
status: active
updated: 2026-12-07
tags:
  - pipeline
  - cdss
  - dhcs
  - geocoding
  - data-quality
provenance:
  source: packages/pipeline/src/
  verified_by: live-sync-run-1-and-idempotency-run-13
trust:
  level: authoritative
  stale_after: 2027-03-07
---

# Daily Ingestion Pipeline & Verified Upstream Quirks

The orchestrator (`packages/pipeline/src/runner.ts`) executes three stages sequentially and records every step in `sync_runs`:

## Stage 1: California CDSS RCFE Sync (`packages/pipeline/src/cdss/`)

- **Source:** Official CDSS Transparency API bulk CSV (`CDSS_CSV_URL`, ~8.3 MB, `13,362` rows).
- **Schema Drift Fail-Fast:** Validates the first 37 exact column names plus column 38 prefix (`Complaint Info`) before touching the database; throws `SchemaDriftError` and triggers optional webhook alerting on mismatch.
- **Incremental Diffing:** Computes a deterministic SHA-256 `row_hash` per facility. Unchanged rows only bump `last_verified_at` in bulk (reducing repeat syncs to ~1.1s); changed rows upsert `facilities`, refresh child tables transactionally, reset `geocode_status = 'pending'` only if the address changed, and log granular `facility_change_events`.

### Verified CDSS CSV Quirks (Preserved by Unit Tests)
1. **Variable-width rows (38–849 columns):** Column 38 is either `"No Complaints"` or repeating 7-column tuples (`Date, #Sub, #Inc, #Uns, #Unf, #TypeA, #TypeB`). Requires `relax_column_count: true`.
2. **Unescaped interior nickname quotes:** e.g. `"KAHDIJA"HEIDI"BAHA"` on live line 1097. Requires `relax_quotes: true` plus `stripStrayWrappingQuotes()`.
3. **Blank `Facility Type` and `County Name`:** Observed on 14 newly added/pending rows. Defaults type to `RESIDENTIAL CARE ELDERLY` and backfills county via US Census FIPS.

## Stage 2: DHCS ALW Roster Sync (`packages/pipeline/src/dhcs/`)

- **Source:** DHCS GIS Data Hub CSV (`DHCS_ALW_CSV_URL`, `1,221` distinct physical locations).
- **Multi-Home NPI Handling:** Keyed on composite `roster_key` because up to 14 distinct ALW homes share one 10-digit organizational NPI.
- **Deterministic Matching:** Matches `address_normalized + zip` (0.98) then `phone_normalized + zip` (0.85), breaking ties by `(statusPriority DESC, cdssFacilityNumber ASC)` for 100% idempotent re-runs.
- **Free Coordinate Backfill:** Copies DHCS `Latitude`/`Longitude` into `facilities.geom` whenever coordinates are not yet set.

## Stage 3: US Census Batch Geocoder (`packages/pipeline/src/geocode/census.ts`)

- **Source:** Free US Census `/geocoder/geographies/addressbatch` API (zero API key, \$0).
- **Chunking & Tolerance:** Sends pending addresses in batches of 400 with automatic retry; partial batch failures mark the run `partial` instead of aborting previously completed stages.
- **County FIPS Backfill:** Maps Census State FIPS `06` + 3-digit California County FIPS (`001`–`115`) to uppercase county names to fill blank CDSS counties automatically.

## Related Documents

- [Database Schema](./database-schema.md)
- [Medi-Cal Assisted Living Waiver (ALW)](../domain/medi-cal-alw-program.md)
- [Local Zero-Cost Runbook](../operations/local-zero-cost-runbook.md)
