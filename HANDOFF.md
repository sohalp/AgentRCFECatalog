# Project Handoff — AgentRCFECatalog

**Last updated:** 2026-12-15  
**Workspace:** `/Users/luna/Dev/AgentRCFECatalog`  
**Budget constraint:** Strictly **\$0** (local-first & forever-free cloud tiers only)

---

## 1. Current Status — PERMANENTLY LIVE (v0.4.1) & IN OFFICIAL MCP REGISTRY AT \$0/MONTH

Phase 1 (Data Engine), Phase 2 (`apps/mcp` + `apps/web`), **permanent \$0 cloud production**, and **Agent Discovery & Indexing Boost (v0.4.1)** are live and verified:

- **Live Production URL (Unified Web + REST API + Remote MCP):** https://californiaresidentialcarefacility.com
  - Directory & Search (`WebSite` + `Dataset` JSON-LD + RFC 8288 `Link` headers + On-Demand Neighborhood Map): https://californiaresidentialcarefacility.com/
  - California Senior Care Data Atlas (+ `.md` mirror, 58-County Interactive SVG Choropleth Map, Small Home Paradox, Type A Distribution, Top 10 Title 22 Citations): https://californiaresidentialcarefacility.com/insights
  - Shareable Side-by-Side Facility Comparison Matrix (+ `.md` mirror, SVG proportional bars, sticky comparison tray): https://californiaresidentialcarefacility.com/compare
  - All 534 California Cities (+ `.md` mirrors + On-Demand Neighborhood Map): https://californiaresidentialcarefacility.com/cities (e.g. `/city/rocklin`, `/city/rocklin.md`)
  - 3 Live-Data Regulatory Guides (+ `.md` mirrors + matching embedded charts): https://californiaresidentialcarefacility.com/guides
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
- **Analytics (PostHog Free Tier — US Cloud, Project `802669`):** Active (`analytics_enabled: true` on Worker) with upgraded dashboard **[California RCFE Traffic & AI Demand](https://us.posthog.com/project/802669/dashboard/2495816)** split into **Live Demand & MCP Usage** (`wSlkIv2r`, `GUa8JPkh`, `Y1ZOvvQR`, `fi2giOmo`) and **Catalog Volume & Crawler Indexing**. Worker tags `traffic_class` + `sample_rate`, capturing `100%` of humans, live AI assistants (`Claude-User`, `ChatGPT-User`, `OAI-SearchBot`, `Perplexity-User`), `Googlebot`, and real `mcp_tool_called` calls while dropping SEO scrapers & synthetic `__*` probes (`0%`) and sampling bulk AI crawlers (`5%`, including `meta-webindexer`, `riverbot`, `keenablebot`) and MCP probes / bulk Bingbot (`10%`).
- **\$0 Infrastructure Hardening (Shipped Dec 12–14):**
  - **Cloudflare WAF Custom Rules (2/5 free rules active on `californiaresidentialcarefacility.com`):**
    - Rule `5725c52916c641b98f2107f1cba961a0` — blocks non-search SEO/bulk scrapers (`MJ12bot`, `DataForSeoBot`, `AhrefsBot`, `SemrushBot`, `DotBot`, `BLEXBot`, `ElevenlabsCrawler`, `Bytespider`, `PetalBot`, `l9scan`) at the edge (`403`) before Worker invocation.
    - Rule `77e67a186fd44d6eb7eb3b7c04f92f34` — blocks vulnerability & secret-file scanner probes (`/.env*`, `/.git`, `/.svn`, `/.codex`, `/wp-admin`, `/wp-login`, `*.php`, `*.sql`, `*.bak`, `*.7z`, `/secrets.json`, `/awsconfig.json`, `/aws-exports.js`) at the edge (`403`).
  - **Cloudflare Edge Cache (`apps/web/src/edge-cache.ts`):** `caches.default` on public `GET` routes with separate HTML vs. `Accept: text/markdown` keys (`__cf_fmt`), `Vary: Accept` preserved, `s-maxage=14400` (4h) on daily-synced facility/city/county/guide routes, `ArrayBuffer` buffering (no stream teeing), and `/mcp` + `/health` uncached.
  - **Worker CPU & Neon Egress Tuning (commit `8505765`, Worker version `f142a55e`):** Hoisted Hono router + stateless Neon HTTP client once per Worker isolate (`apps/web/src/worker.ts`) to eliminate `exceededCpu` 503s under Workers Free's 10ms CPU limit; replaced `SELECT *` with explicit 31-column `CANONICAL_FACILITY_COLUMNS` projection (dropping 17 unused columns incl. PostGIS `geom` hex & hashes), collapsed `getDetailedFacilityProfile()` into 1 parallel roundtrip (eliminating duplicate `complaints` query), filtered search complaints to 3 years in SQL (`packages/db/src/queries.ts`); added 15-minute in-isolate TTL cache for daily aggregates (`apps/web/src/repository.ts`); lowered Worker log/trace sampling to `0.1` (`apps/web/wrangler.jsonc`); added cached SVG `/favicon.ico`; tightened `robots.txt` (`Disallow: /api/v1/` and `/*?` for bulk crawlers incl. `Meta-WebIndexer`, `Disallow: /` for SEO scrapers, full `Allow: /` for live AI assistants).
- **Distribution Status (as of Dec 14):**
  - **Google Search Console & Bing Webmaster Tools:** Submitted (`Googlebot` ramped 7× overnight to `464` hits on Dec 14; `Bingbot` ~`5k` hits; `GPTBot` and `ClaudeBot` already completed full-catalog crawls).
  - **Glama:** Live & scored at https://glama.ai/mcp/connectors/com.californiaresidentialcarefacility/california-rcfe-catalog (footer backlink live in `apps/web/src/ui/Layout.tsx`).
  - **`punkpeye/awesome-remote-mcp-servers`:** [PR #8335](https://github.com/punkpeye/awesome-remote-mcp-servers/pull/8335) open with CI passing (`endpoint-ok`, `has-connector`), awaiting maintainer merge.
  - **Smithery:** Self-serve submissions sunset Oct 31, 2026 (skipped).
  - **PulseMCP:** Manual submission form paused; auto-imports from Official MCP Registry once reopened.
- **Accessible Data Visuals Suite — Batches 1–3 (Shipped Dec 15, Worker version `d95fa595`, `353.70 KiB` gzipped, `30/30` Vitest tests, `12/12` live Neon evals):**
  - **Batch 1 (`b60c503`):** `/insights` Data Atlas (+ `/insights.md`), official Teale Albers 58-county California SVG choropleth map (`4` interactive lenses: Licensed Homes, Licensed Beds, Medi-Cal ALW Access across `15/58` counties, Zero Type A Rate), "Small Home Paradox" Homes vs. Beds split (`80.6%` homes / `19.3%` beds vs. `12.3%` large campuses / `74.3%` beds), Type A distribution strip, and Top 10 Title 22 Citations chart + tour questions across `/insights`, `/counties`, `/`, and all 3 `/guides/*` pages.
  - **Batch 2 (`6e43e21`):** Pure-SSR **Peer Compliance Context** benchmark (`GROUPING SETS` county + size-tier cohort with automatic `<5` peer statewide fallback, 15-min isolate cache) and 2-lane chronological **CDSS Inspection & Complaint Timeline** + recency badge on all `13,380+` `/facility/:id` pages.
  - **Batch 3:** On-demand lazy-loaded **Neighborhood Pin Map** (free Leaflet + CartoDB Positron tiles + offline SVG fallback) on `/`, `/city/:slug`, and `/county/:slug`; shareable **`/compare`** (+ `/compare.md`) visual matrix with SVG comparison bars, `+ Compare` buttons, sticky comparison tray, and versioned `/assets/styles.css?v=3` cache-busting.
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
  - `npm run build`, `npm run typecheck`, and `npm test` (**27/27** Vitest tests) passing
  - Live Web + Unified MCP + Agent Discovery Boost eval suite (`npm run web:eval`) passing **9/9** against live Neon (`13,364` facilities, `534` CA cities, `82.7%` Markdown byte savings)
  - Wrangler Worker deployed live (`v0.4.1`, `316.17 KiB` gzipped, version `f142a55e`) at `https://californiaresidentialcarefacility.com`, Official MCP Registry published (`active`), Glama connector live, and IndexNow bootstrap push verified (`1,094` URLs, `HTTP 200 OK`)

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

## 5. Where to Pick Up Next — Health Check & Organic Growth

1. **Run the 24–48h post-optimization health check (baseline as of Dec 14 14:46 UTC):**
   - **Cloudflare Workers:** Confirm `exceededCpu` 503s (was `264` on Dec 14 before commit `8505765`) dropped to `0`, daily Worker requests stay well under `100k/day` (was `24.8k` partial Dec 14), and Edge Cache hits keep rising.
   - **Neon Free (`ancient-hat-91330618`):** Confirm egress burn flattened well below `5.0 GB/month` (was `2.43 GB / 5.0 GB` = `48.5%` on Dec 14; compute `20.0 / 100 CU-hours` = `20%`).
   - **PostHog ([California RCFE Traffic & AI Demand](https://us.posthog.com/project/802669/dashboard/2495816)):** Confirm `Googlebot` keeps ramping (jumped 7× to `464` on Dec 14) and track real **Live Demand & MCP Usage** (`Claude-User`, `ChatGPT-User`, human browsers).
2. **Optional organic growth moves (from `docs/operations/agent-distribution-kit.md`):**
   - Share 1 community post on `r/mcp`, `r/AgingParents`, or **Show HN** using the non-spammy drafts provided.
   - Add a backlink from `seniorshomesafetychecklist.com` pointing to `https://californiaresidentialcarefacility.com` to speed up Google domain indexing.
3. **Track [PR #8335](https://github.com/punkpeye/awesome-remote-mcp-servers/pull/8335):**
   - Already CI-green (`endpoint-ok`, `has-connector`) with verified Glama footer backlink; awaiting maintainer merge.
4. **Optional Phase 3 (once organic demand builds in PostHog):**
   - Pull top queried cities, filters (`alw_only`, `zero_type_a`, `max_capacity`), and `cdss_facility_number` profiles from real humans & live AI assistants to prioritize a "Claim Your Facility" portal.
