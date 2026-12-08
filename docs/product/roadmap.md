---
type: roadmap
title: Phased Execution Roadmap & Launch Wedge
description: Four-phase delivery plan from automated California state data ingestion through agent protocols, owner inventory, and monetization.
status: active
updated: 2026-12-07
tags:
  - roadmap
  - phases
  - gtm
  - launch-wedge
provenance:
  source: AgentRCFECatalog execution plan & Phase 1 verification runs
  verified_by: project-owner
trust:
  level: authoritative
  stale_after: 2027-03-07
---

# Phased Execution Roadmap & Launch Wedge

## Operating Principle: \$0 Local-First Bootstrap

During early phases, the platform operates at **\$0 infrastructure and API cost** using free official California datasets (CDSS Transparency API, DHCS GIS Hub), the free US Census Batch Geocoder, deterministic Title 22 parsing (no LLM calls), local Docker PostGIS, and free macOS `launchd` / GitHub Actions scheduling.

## Phase Breakdown

### Phase 1: Automated State Data & Compliance Engine — **Complete**
- PostgreSQL + PostGIS database (`@rcfe/db`) with 7 normalized tables and GIST spatial index.
- Daily statewide CDSS RCFE bulk CSV ingestion (`13,362` facilities, all statuses retained) with hash-based diffing and field-level `facility_change_events`.
- DHCS Assisted Living Waiver (ALW) roster matching (`address + ZIP` and `phone + ZIP`) with composite `roster_key` handling multi-home organizational NPIs.
- Free US Census Batch Geocoder populating PostGIS coordinates and backfilling missing counties via California FIPS codes.
- Deterministic Title 22 & H&S Code § 1569 plain-English citation notes (`@rcfe/shared`) and CLI (`@rcfe/pipeline`).

### Phase 2: Multi-Protocol Agent Accessibility Stack — **Complete**
- **`apps/mcp` (Phase 2A — Complete):** Read-only MCP server (`search_rcfes`, `get_facility_profile`, `compare_rcfes`, `get_california_rcfe_stats`) + 2 MCP resources over both `stdio` and Streamable HTTP (`/mcp`, `/health`), verified live across 5 Golden Scenarios against all `13,362` CA facilities.
- **`apps/web` (Phase 2B — Complete):** Calm civic-healthcare Hono SSR directory (`/` search, `/facility/{id}` dossiers, `/counties`, `/county/{slug}`), Schema.org JSON-LD (`LocalBusiness` + `FAQPage`), Markdown mirrors (`/facility/{id}.md`, **82.8%** smaller than HTML), `/llms.txt`, `/llms-full.txt`, OpenAPI 3.1 REST API (`/api/v1/*`, `/openapi.json`), declarative WebMCP contracts, and automated 6-part eval suite (`6/6` passing).
- **Analytics (Deferred / PostHog Free Tier):** Add PostHog event capture across `apps/mcp` and `apps/web` to track AI client usage, top searched geographies, and highest-interest facilities for Phase 3 outreach.

### Phase 3: Closing the "State Data Gap" (Proprietary Inventory & Reviews) — **Planned**
- Decide review enrichment source/ToS strategy and add normalized review tables.
- Add `proprietary_inventory` and `facility_claims` tables via Drizzle migrations.
- Launch free **"Claim Your RCFE Profile"** portal for administrators to publish live open bed counts, room-type pricing, and clinical capabilities (dementia care, hospice waiver, awake night staff, insulin management) via web dashboard or SMS/email webhook.

### Phase 4: Agent-Native Monetization & B2B Licensing — **Planned**
- Enable compliant `request_pricing_and_tour` execution tools with mandatory SB 875 disclosure acknowledgment logging.
- Launch Operator SaaS subscriptions for real-time inventory feeds and local competitor citation alerts.
- Release metered B2B API keys / HTTP 402 (`x402`) endpoints and crawler tolling.

## Go-To-Market Wedge: Hyper-Local Launch

Launching statewide with unverified live bed availability causes AI agents to encounter stale inventory and deprioritize the source.

- **Launch Metro:** **Sacramento & Placer Counties** (`1,496` facilities total in the metro).
- **Wedge Strategy:** Maintain 100% statewide regulatory coverage while concentrating manual operator outreach and proprietary bed-opening seeding on the top 100 licensed 6-bed board-and-care homes and assisted living communities in Sacramento/Placer first, then distribute the Remote MCP server in public agent registries.

## Related Documents

- [Vision & Architecture](./vision-and-architecture.md)
- [Monetization Model](./monetization-model.md)
- [Ingestion Pipeline](../data/ingestion-pipeline.md)
