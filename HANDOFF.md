# Project Handoff — AgentRCFECatalog

**Last updated:** 2026-12-07  
**Workspace:** `/Users/luna/Dev/AgentRCFECatalog`  
**Budget constraint:** Strictly **\$0** (local-first; free public APIs & free-tier tooling only)

---

## 1. Current Status — Phase 1 & Phase 2 (`apps/mcp` + `apps/web`) Complete & Verified

Phase 1 (Automated California RCFE Data & Compliance Engine) and **all of Phase 2** (`apps/mcp` + `apps/web` + automated evals) are fully built, tested, Git-tracked, documented in the **OKF (Open Knowledge Format)** bundle (`docs/index.md`), geocoded statewide, and scheduled daily via macOS `launchd` at **\$0**.

### Live Data Currently Loaded in Local PostGIS
- **Database:** `agent-rcfe-postgis` (`postgis/postgis:16-3.4-alpine` via `docker-compose.yml`), `DATABASE_URL` in `.env` (`postgres://rcfe:rcfe_local_dev@localhost:5432/rcfe_catalog`)
- **CDSS RCFE dataset (`ResidentialElderCareFacility11292026.csv`):**
  - `13,362` facilities (all statuses retained: `8,632` Licensed, `3,772` Closed, `934` Pending, `24` On Probation)
  - `101,773` inspection/visit rows
  - `60,090` citation rows with deterministic Title 22 / H&S Code § 1569 plain-English notes
  - `27,869` individual complaint records
- **DHCS Assisted Living Waiver (ALW) roster:**
  - `1,221` distinct physical ALW locations ingested
  - `1,099` matched to CDSS facilities (`1,057` address+ZIP, `42` phone+ZIP); `1,090` unique RCFEs flagged `accepts_alw_medi_cal = true` with DHCS coordinates backfilled at \$0
- **Statewide PostGIS Geocoding (DHCS + Free US Census Batch Geocoder):**
  - **`13,034 / 13,362` facilities geocoded statewide (97.5% coverage!)** into PostGIS `geography(Point, 4326)` with `0` failed batches
  - All `14` blank-county rows automatically backfilled via California County FIPS codes
  - `.env` configured with `GEOCODE_COUNTIES=ALL` so newly added CA facilities auto-geocode on future daily syncs
- **Automation & Docs:**
  - Free daily macOS `launchd` job installed and loaded (`~/Library/LaunchAgents/com.agentrcfecatalog.daily-sync.plist`, runs daily at **06:00 local time**)
  - Full **OKF (Open Knowledge Format)** product documentation bundle created at `docs/index.md` (`16` cross-linked Markdown files with YAML frontmatter, provenance, and trust metadata)
  - Git repository initialized on `main` with clean initial commit
- **Phase 2A — MCP Server (`apps/mcp`):**
  - 4 read-only MCP tools (`search_rcfes`, `get_facility_profile`, `compare_rcfes`, `get_california_rcfe_stats`) + 2 resources (`rcfe://guides/california-regulations`, `rcfe://facility/{cdss_facility_number}`)
  - Supports both `stdio` (`npm run mcp:stdio` or `node apps/mcp/dist/stdio.js`) and Streamable HTTP (`npm run mcp:http` on `http://127.0.0.1:3100/mcp`)
  - Verified live across all 5 Golden Scenarios on both transports (`3ms–12ms` warm queries; Rocklin 10-mi `<=6`-bed 0-Type-A returned `284` homes; Sacramento ALW returned `77` homes all with `can_route_paid_leads: false`)
- **Phase 2B — Web Directory, REST API & Agent Mirrors (`apps/web`):**
  - Calm civic-healthcare Hono SSR server (`npm run web:dev` / `npm run web:start` on `http://127.0.0.1:3000`) with zero-JS SSR pages (`/`, `/facility/{id}`, `/counties`, `/county/{slug}`), Schema.org JSON-LD (`LocalBusiness` + `FAQPage`), `/facility/{id}.md` Markdown mirrors (**82.8% smaller** than HTML), `/llms.txt`, `/llms-full.txt`, OpenAPI 3.1 (`/openapi.json`), `/api/v1/*`, and declarative WebMCP contracts
  - Automated 6-dimension eval suite (`npm run web:eval`): **`6/6` passed** (`2ms` `.md`, `3ms` SSR dossier, `26ms` SSR search, `63ms` PostGIS radius API, `0` AI-slop tokens)
- **Verification:**
  - `npm run build`, `npm run typecheck`, and `npm test` (**19/19** Vitest tests) passing
  - Live MCP verifier (`npm --workspace @rcfe/mcp run verify:live`) passing over both HTTP and stdio
  - Live Web eval suite (`npm run web:eval`) passing **6/6**
  - Full initial live sync verified (`47.2s`), idempotent re-run verified (`1.1s`, zero spurious diffs)

---

## 2. Locked-In Architecture & Key Decisions

- **Monorepo:** Native `npm` workspaces (`Node v26.11.1`, `npm 11.20.0`)
  - `packages/shared` — Zod canonical schemas, normalization, H&S Code § 1569.47 / ALW `can_route_paid_leads` guardrail, deterministic Title 22 lookup (60+ top sections)
  - `packages/db` — Drizzle ORM + PostGIS schema (`facilities`, `inspections`, `citations`, `complaints`, `dhcs_alw_rosters`, `sync_runs`, `facility_change_events`), GIST spatial index, idempotent SQL migration runner, geospatial query helpers
  - `packages/pipeline` — CDSS CSV parser/sync, DHCS ALW parser/sync, US Census Batch Geocoder, local disk cache (`data/cache/`), `sync_runs` tracking, optional Slack/Discord webhook alerting, CLI
- **Live Data Sources (all \$0):**
  - **CDSS Transparency API CSV:** `https://www.ccld.dss.ca.gov/transparencyapi/api/DownloadStateData?id=ResidentialElderCareFacility&GUID=5ad52196-a582-46e6-9674-8d3bd59e8deb`
  - **DHCS ALW CSV:** `https://gis.dhcs.ca.gov/api/download/v1/items/c9b6f8ecdd194f46be0ea41d46b875c3/csv?layers=0`
  - **Geocoder:** US Census Batch Geocoder (`https://geocoding.geo.census.gov/geocoder/geographies/addressbatch`)
- **Explicitly Deferred for Later:**
  - CCLD HTML detail-page / LIC 809 PDF scraping (skipped in Phase 1 because the Transparency API CSV already provides visit dates, Type A/B counts, Title 22 citation codes, POC dates, and per-complaint breakdowns)
  - External review tables & enrichment (vendor/ToS TBD; revisit once ready)
  - Phase 3/4 tables (`proprietary_inventory`, `facility_claims`, SB 875 disclosure logs) — add via Drizzle migrations when entering Phases 2–4

---

## 3. Real-World Data Quirks Already Handled (Don't Undo!)

1. **Variable-width CDSS CSV rows:** Columns 38+ expand into repeating 7-column complaint tuples (`38` to `849` columns per row). `csv-parse` must keep `relax_column_count: true`.
2. **Unescaped interior quotes in CDSS names:** e.g. `"KAHDIJA"HEIDI"BAHA"` on line 1097. Handled via `relax_quotes: true` + `stripStrayWrappingQuotes()` (covered by regression test).
3. **Blank `Facility Type` & `County Name`:** 14 newly added/pending CDSS rows omit both; defaulted to `RESIDENTIAL CARE ELDERLY` and county is backfilled from Census FIPS.
4. **DHCS NPIs are NOT CDSS Facility Numbers, and aren't unique:** DHCS `Number` is a 10-digit NPI, and 84 organizational NPIs cover up to 14 distinct ALW homes. Keyed by composite `roster_key = sha256(npi|address|zip|businessName)` and matched to CDSS via `address + ZIP` / `phone + ZIP` with deterministic tie-breaking on `(statusPriority DESC, cdssFacilityNumber ASC)`.

---

## 4. Quick Commands to Resume Tomorrow

```bash
cd /Users/luna/Dev/AgentRCFECatalog

# Ensure local PostGIS is running
npm run db:up

# Check current DB totals & recent sync runs
npm run pipeline status

# Run a daily sync (uses local cache for 12h; pass --no-cache to force fresh download)
npm run sync

# Test a PostGIS radius search (licensed <=6-bed homes within 10 mi of Rocklin, 0 Type A citations)
npm run query -- --lat=38.7907 --lng=-121.2358 --radius=10 --max-capacity=6 --zero-type-a --limit=5

# Inspect a single facility's canonical JSON
npm run pipeline inspect 312700311

# Run build, typecheck, and tests
npm run build && npm run typecheck && npm test
```

---

## 5. Where to Pick Up Next (Recommended Order)

### Immediate Quick Wins
1. **Visual walkthrough on your Mac:** Run `npm run web:dev` and open `http://127.0.0.1:3000` (and `/facility/312700311`, `/facility/198603445`, `/counties`) to inspect the UI firsthand (Chrome DevTools remote debugging was unavailable while away from the Mac).
2. **Push to GitHub:** `git remote add origin https://github.com/psohal/AgentRCFECatalog.git && git push -u origin main`.
3. **Optional PostHog Analytics (Free Tier):** Wire PostHog event capture into `apps/mcp` and `apps/web` to track AI client platforms (`clientInfo`/`User-Agent`), top searched counties/cities, and most-queried facilities for Phase 3 outreach.

### Next Major Milestone: Phase 3 — Proprietary Inventory, Owner Claiming & Review Enrichment
- Decide review enrichment strategy/vendor (keeping \$0/ToS constraints in mind) and add normalized review tables.
- Add Drizzle migrations for `proprietary_inventory` (live open beds, monthly base rates, clinical care capabilities) and `facility_claims` (administrator verification + magic-link update portal).
- Launch hyper-local operator seeding across top 100 licensed homes in **Sacramento & Placer Counties**.
