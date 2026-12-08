# AgentRCFECatalog — Phase 1: Automated California RCFE Data & Compliance Engine

A **\$0 local-first** TypeScript monorepo that catalogs all **13,362+ California Residential Care Facilities for the Elderly (RCFEs)** daily, enriches them with DHCS Assisted Living Waiver (ALW) eligibility and PostGIS geospatial coordinates, and exposes deterministic, hallucination-free compliance summaries with full source provenance.

## Documentation (OKF Bundle)

Full product strategy, California RCFE regulatory compliance rules, canonical schemas, and zero-cost operations runbooks live in the **Open Knowledge Format (OKF)** bundle at [`docs/index.md`](./docs/index.md).

## Architecture (Phase 1)

- **`apps/web`**: Calm civic-healthcare Hono SSR directory (`npm run web:dev`, `http://127.0.0.1:3000`) serving SSR facility dossiers, Schema.org JSON-LD, `/facility/{id}.md` Markdown mirrors (`82.8%` smaller than HTML), `/llms.txt`, OpenAPI 3.1 (`/openapi.json`), `/api/v1/*`, WebMCP tool contracts, and automated 6-part evals (`npm run web:eval`).
- **`apps/mcp`**: Model Context Protocol server (`@modelcontextprotocol/sdk`) exposing 4 read-only tools (`search_rcfes`, `get_facility_profile`, `compare_rcfes`, `get_california_rcfe_stats`) and 2 resources over both `stdio` (`npm run mcp:stdio`) and Streamable HTTP (`npm run mcp:http`).
- **`packages/shared`**: Canonical facility Zod schemas, normalization utilities, California H&S Code § 1569.47 lead-eligibility checks, and a deterministic Title 22 / H&S Code § 1569 regulation lookup engine.
- **`packages/db`**: Drizzle ORM + PostgreSQL/PostGIS schema (`facilities`, `inspections`, `citations`, `complaints`, `dhcs_alw_rosters`, `sync_runs`, `facility_change_events`), spatial GIST index, SQL migration runner, and geospatial radius query helpers.
- **`packages/pipeline`**:
  - **CDSS Transparency API CSV sync**: Custom parser supporting CDSS's variable-width rows (38–849 columns), schema-drift fail-fast protection, hash-based incremental diffing, and field-level `facility_change_events` auditing.
  - **DHCS ALW roster sync**: Matches DHCS 10-digit NPI ALW records to CDSS 9-digit facility numbers via normalized `address + ZIP` and `phone + ZIP`, setting `accepts_alw_medi_cal` and backfilling DHCS coordinates at \$0.
  - **US Census Batch Geocoder**: Free US government batch geocoder populating PostGIS `geography(Point, 4326)` points and backfilling missing `county` names via California County FIPS codes.
  - **CLI & Observability**: `sync`, `sync-cdss`, `sync-dhcs`, `geocode`, `query`, `inspect`, and `status` commands, plus optional Slack/Discord webhook alerting.

## Quickstart (\$0 Local Setup)

### 1. Install dependencies & configure `.env`

```bash
cp .env.example .env
npm install
```

### 2. Start local PostgreSQL + PostGIS and run migrations

```bash
npm run db:up
npm run db:migrate
```

### 3. Run the daily sync pipeline

```bash
# Full statewide CDSS + DHCS sync + Census geocoding for GEOCODE_COUNTIES (default: SACRAMENTO,PLACER)
npm run sync

# Or geocode all California counties statewide:
npm run geocode -- --counties=ALL
```

### 4. Query facilities via PostGIS radius search

```bash
# Licensed 6-bed homes within 10 miles of Rocklin, CA with zero Type A citations
npm run query -- --lat=38.7907 --lng=-121.2358 --radius=10 --max-capacity=6 --zero-type-a --limit=5

# Inspect a single facility by 9-digit CDSS Facility Number
npm run pipeline inspect 015601302

# View catalog totals and recent sync runs
npm run pipeline status
```

## Free Daily Automation Options

### Option A: Local macOS `launchd` (\$0, runs on your Mac at 6:00 AM daily)

```bash
bash scripts/install-launchd.sh
```

### Option B: GitHub Actions (\$0 free tier)

`.github/workflows/daily-sync.yml` runs daily at `13:00 UTC`. Configure `DATABASE_URL` (e.g., Neon or Supabase free-tier PostGIS) and optional `ALERT_WEBHOOK_URL` in your repository secrets.

## Testing & Verification

```bash
npm run typecheck
npm test
```
