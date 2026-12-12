# Project Handoff — AgentRCFECatalog

**Last updated:** 2026-12-10  
**Workspace:** `/Users/luna/Dev/AgentRCFECatalog`  
**Budget constraint:** Strictly **\$0** (local-first & forever-free cloud tiers only)

---

## 1. Current Status — PERMANENTLY LIVE (v0.4.1) & IN OFFICIAL MCP REGISTRY AT \$0/MONTH

Phase 1 (Data Engine), Phase 2 (`apps/mcp` + `apps/web`), **permanent \$0 cloud production**, and **Agent Discovery & Indexing Boost (v0.4.1)** are live and verified:

- **Live Production URL (Unified Web + REST API + Remote MCP):** https://californiaresidentialcarefacility.com
  - Directory & Search (`WebSite` + `Dataset` JSON-LD + RFC 8288 `Link` headers): https://californiaresidentialcarefacility.com/
  - All 534 California Cities (+ `.md` mirrors): https://californiaresidentialcarefacility.com/cities (e.g. `/city/rocklin`, `/city/rocklin.md`)
  - 3 Live-Data Regulatory Guides (+ `.md` mirrors): https://californiaresidentialcarefacility.com/guides
  - Remote MCP Server (Streamable HTTP, 4 tools + 2 resources + 3 prompts + `canonical_url` citations): https://californiaresidentialcarefacility.com/mcp
  - Official MCP Registry Listing: `com.californiaresidentialcarefacility/california-rcfe-catalog@0.4.1` (`status: "active"` at https://registry.modelcontextprotocol.io/v0/servers?search=california-rcfe-catalog)
  - MCP Server Card (SEP-2127): https://californiaresidentialcarefacility.com/.well-known/mcp/server-card.json (and `/.well-known/mcp.json`)
  - RFC 9727 API Catalog: https://californiaresidentialcarefacility.com/.well-known/api-catalog
  - Agent Readability Index: https://californiaresidentialcarefacility.com/llms.txt
  - OpenAPI 3.1 Spec: https://californiaresidentialcarefacility.com/openapi.json
  - XML Sitemap Index (Core + 58 Counties + 534 Cities + 7 Facility Shards): https://californiaresidentialcarefacility.com/sitemap.xml
  - IndexNow Instant Indexing (Bing & ChatGPT Search): **1,094** priority URLs pushed (`HTTP 200 OK`) + automated daily delta pings in `.github/workflows/daily-sync.yml`
  - Health Check: https://californiaresidentialcarefacility.com/health (`version: "0.4.1"`)
- **Cloud Database (Neon Free PostGIS):** Project `ancient-hat-91330618` (org `org-falling-firefly-87786274`, branch `production`, currently `13,364` CA facilities synced daily) — https://console.neon.tech/app/projects/ancient-hat-91330618/
- **GitHub & Daily Cloud Sync:** https://github.com/sohalp/AgentRCFECatalog (`DATABASE_URL` Actions secret configured; `.github/workflows/daily-sync.yml` runs daily at `13:00 UTC`; repo description, homepage, and 9 discovery topics configured)
- **Analytics (PostHog Free Tier — US Cloud):** Active (`analytics_enabled: true` on Worker; tracks `mcp_initialize`, `mcp_tool_called`, `facility_viewed`, `directory_searched`, `city_viewed`, and `guide_viewed` with privacy-safe daily-salted SHA-256 `anon_*` IDs)
- **Owner Claim Portal (Phase 3):** Intentionally deferred until live public traffic & PostHog data prove demand.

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
- **Cloudflare Workers + Neon + PostHog Production Readiness:**
  - Unified `POST /mcp` directly inside `apps/web` (`WebStandardStreamableHTTPServerTransport`) so a single edge Worker serves Web SSR, Markdown mirrors, `/llms.txt`, `/openapi.json`, `/api/v1/*`, `/robots.txt`, `/sitemap.xml` (7 paginated facility sitemaps), AND Remote MCP (`/mcp`)
  - Stateless Neon HTTP Drizzle driver (`@rcfe/db/neon`), Worker entrypoint (`apps/web/src/worker.ts`), and `apps/web/wrangler.jsonc` (`compatibility_date: "2026-12-08"`, `nodejs_compat`, Logs + Traces observability, Smart Placement) — verified via `wrangler deploy --dry-run` (**`301 KiB` gzipped**)
  - Privacy-safe PostHog analytics (`apps/web/src/analytics/posthog.ts`) attached to `ctx.waitUntil()` with daily-salted SHA-256 `anon_*` distinct IDs and AI agent family classification
  - Step-by-step launch guide in `docs/operations/go-live-checklist.md`
- **Verification:**
  - `npm run build`, `npm run typecheck`, and `npm test` (**24/24** Vitest tests) passing
  - Live Web + Unified MCP + Agent Discovery Boost eval suite (`npm run web:eval`) passing **9/9** against live Neon (`13,364` facilities, `534` CA cities, `82.7%` Markdown byte savings)
  - Wrangler Worker deployed live (`v0.4.1`, `312.71 KiB` gzipped) at `https://californiaresidentialcarefacility.com`, Official MCP Registry published (`active`), and IndexNow bootstrap push verified (`1,094` URLs, `HTTP 200 OK`)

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

## 5. Where to Pick Up Next — Drive Traction & Measure Demand

1. **Run the 15-minute zero-cost submission playbook in `docs/operations/agent-distribution-kit.md`:**
   - Submit `https://californiaresidentialcarefacility.com/sitemap.xml` to **Google Search Console** & **Bing Webmaster Tools** (powers ChatGPT Search).
   - Register `https://californiaresidentialcarefacility.com/mcp` in **Smithery**, **Glama**, **PulseMCP**, and **`awesome-mcp-servers`** using the ready-to-paste copy.
   - Share on `r/mcp`, `r/ClaudeAI`, `r/AgingParents`, and Show HN using the non-spammy drafts provided.
2. **Test your permanent Remote MCP URL in Claude.ai / ChatGPT:**
   - Add custom connector: `https://californiaresidentialcarefacility.com/mcp`
3. **Watch PostHog (US Cloud):**
   - Track `ai_agent_family`, top `city_viewed` cities, top `guide_viewed` guides, and specific `cdss_facility_number` profiles queried most.
4. **Optional Phase 3 (once traction proves demand):**
   - Build `proprietary_inventory` + `facility_claims` ("Claim Your Facility" portal) targeting the highest-queried counties/homes from PostHog.
