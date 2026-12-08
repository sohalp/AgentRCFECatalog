---
type: reference
title: Phase 1 PostgreSQL + PostGIS Database Schema
description: Schema inventory, geospatial indexes, provenance tracking, and migration strategy for @rcfe/db.
status: active
updated: 2026-12-07
tags:
  - data
  - postgres
  - postgis
  - drizzle
  - migrations
provenance:
  source: packages/db/drizzle/0000_init_postgis.sql & packages/db/src/schema.ts
  verified_by: live-migration-and-sync
trust:
  level: authoritative
  stale_after: 2027-03-07
---

# Phase 1 PostgreSQL + PostGIS Database Schema

All Phase 1 tables are created by the idempotent SQL migration `packages/db/drizzle/0000_init_postgis.sql` (tracked in `_schema_migrations`) and modeled in Drizzle ORM (`packages/db/src/schema.ts`).

## Table Inventory

| Table | Primary / Unique Key | Purpose |
| --- | --- | --- |
| `facilities` | `cdss_facility_number` (`VARCHAR(9)`) | Core California RCFE catalog (all statuses retained), PostGIS `geom GEOGRAPHY(Point, 4326)`, `accepts_alw_medi_cal`, CDSS compliance counters, `row_hash` & `geocoded_address_hash` for incremental diffing. |
| `inspections` | `id` (`BIGSERIAL`), FK `facilities` | Individual visit dates categorized as `inspection`, `other`, or `all_unclassified`. |
| `citations` | `id` (`BIGSERIAL`), FK `facilities` | Ordered Title 22 / H&S Code citations (`raw_code`, `base_section`, `authority`, `poc_date`, deterministic `plain_english_note`). |
| `complaints` | `id` (`BIGSERIAL`), FK `facilities` | Per-complaint dated tuples parsed from CDSS trailing columns (`substantiated`, `inconclusive`, `unsubstantiated`, `unfounded`, `type_a`, `type_b`). |
| `dhcs_alw_rosters` | `roster_key` (`VARCHAR(64) UNIQUE`) | DHCS ALW participating locations (non-unique `npi_number`, normalized address/phone, coordinates, matched `cdss_facility_number`, `match_method`, `match_confidence`, `is_active`). |
| `sync_runs` | `id` (`BIGSERIAL`) | Observability log for `full_daily`, `cdss_csv`, `dhcs_alw`, and `geocode_census` executions with counts, `source_sha256`, metadata JSONB, and errors. |
| `facility_change_events` | `id` (`BIGSERIAL`), FK `facilities` | Field-level audit log tracking `facility_added`, `status_changed`, `capacity_changed`, `administrator_changed`, `last_visit_changed`, `citations_changed`, and `alw_changed`. |

## Spatial & Query Indexes

- `idx_facilities_geom` — `GIST (geom)` powering sub-millisecond `ST_DWithin` / `ST_Distance` radius searches in `packages/db/src/queries.ts`.
- `idx_facilities_county_status`, `idx_facilities_status_alw` — fast filtering by county, license status, and ALW eligibility.
- `idx_facilities_addr_zip`, `idx_facilities_phone_zip` — fast DHCS ALW matching lookups.
- `idx_facilities_geocode_status` — fast pending-address selection for Census Batch Geocoder.

## Storage & Provenance Policy

Production PostgreSQL stores only structured parsed rows, `source_url`, `last_verified_at`, and content `sha256` hashes to stay well within free-tier database limits. Raw CSV downloads are cached locally in the gitignored `data/cache/` directory during development runs.

## Related Documents

- [Canonical Facility Schema](./canonical-facility-schema.md)
- [Ingestion Pipeline & Upstream Quirks](./ingestion-pipeline.md)
- [Local Zero-Cost Runbook](../operations/local-zero-cost-runbook.md)
