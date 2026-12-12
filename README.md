# California RCFE Catalog (`AgentRCFECatalog`)

A **\$0/month**, always-on directory and AI-agent API covering all **13,364+ California Residential Care Facilities for the Elderly (RCFEs)** — synced daily from California state agencies (CDSS & DHCS) and hosted permanently in the cloud.

---

## 1. Where Everything Lives (Your Live System at a Glance)

You do **not** need your Mac turned on for this to stay online or stay up to date. Everything runs in forever-free cloud tiers:

| Piece | Service | What It Does | Link / Location | Cost |
| --- | --- | --- | --- | --- |
| **Live Website & Remote MCP** | **Cloudflare Workers** | Serves the human web directory, Markdown mirrors, REST API, sitemaps, AND the Remote MCP server from one global edge URL. | https://californiaresidentialcarefacility.com | \$0/mo |
| **Cloud Database** | **Neon (PostgreSQL + PostGIS)** | Stores all `13,364` facilities, `101k+` visits, `60k+` Title 22 citations, `27k+` complaints, `1,083` Medi-Cal ALW matches, and `13,037` PostGIS map coordinates. | [Neon Console (`ancient-hat-91330618`)](https://console.neon.tech/app/projects/ancient-hat-91330618/) | \$0/mo |
| **Daily Auto-Updater** | **GitHub Actions** | Wakes up every morning at `13:00 UTC` (~5–6 AM Pacific), downloads fresh CDSS & DHCS files, diffs changes, and geocodes any brand-new addresses into Neon. | [GitHub Repo & Actions](https://github.com/sohalp/AgentRCFECatalog) | \$0/mo |
| **Usage Analytics** | **PostHog (US Cloud)** | Tracks which AI assistants (Claude, ChatGPT, Perplexity), counties, and specific facilities get queried most (privacy-safe hashed IDs, zero PII). | https://us.posthog.com | \$0/mo |
| **Local Codebase** | **Your Mac** | Source code, tests, evals, and documentation. | `/Users/luna/Dev/AgentRCFECatalog` | \$0/mo |

---

## 2. How the Pieces Connect

```mermaid
flowchart LR
    CA["California Public Data ($0)\nCDSS CSV + DHCS ALW + US Census"] --> GHA["GitHub Actions\nDaily Sync (13:00 UTC)"]
    GHA --> DB[("Neon PostGIS\n13,364 CA RCFEs")]
    DB --> Worker["Cloudflare Worker (apps/web)\ncaliforniaresidentialcarefacility.com"]
    Worker --> Humans["Families & Search Engines\n/, /cities, /guides, /facility/:id, /sitemap.xml"]
    Worker --> Agents["AI Assistants (Claude / ChatGPT / Bots)\n/mcp, /.well-known/mcp/server-card.json, Accept: text/markdown, /llms.txt"]
    Worker -. "async waitUntil()" .-> PH["PostHog Analytics\nDemand & Top Facilities"]
```

---

## 3. Your Important Live URLs

- **Human Web Directory & Search:** https://californiaresidentialcarefacility.com/
- **All 534 California City Pages:** https://californiaresidentialcarefacility.com/cities (e.g., [/city/rocklin](https://californiaresidentialcarefacility.com/city/rocklin))
- **3 Live-Data California Regulatory Guides (+ `.md` mirrors):** https://californiaresidentialcarefacility.com/guides
- **Remote MCP Server (for Claude.ai / ChatGPT):** https://californiaresidentialcarefacility.com/mcp
- **Official MCP Registry Listing:** `com.californiaresidentialcarefacility/california-rcfe-catalog@0.4.1` ([verify live](https://registry.modelcontextprotocol.io/v0/servers?search=california-rcfe-catalog))
- **MCP Server Card (SEP-2127 Auto-Discovery):** https://californiaresidentialcarefacility.com/.well-known/mcp/server-card.json
- **RFC 9727 API Catalog:** https://californiaresidentialcarefacility.com/.well-known/api-catalog
- **Example Facility Dossier (Human / `Accept: text/markdown`):** https://californiaresidentialcarefacility.com/facility/312700311
- **Example Facility Mirror (AI Markdown, 82.7% smaller):** https://californiaresidentialcarefacility.com/facility/312700311.md
- **AI Readability Index (`/llms.txt`):** https://californiaresidentialcarefacility.com/llms.txt
- **OpenAPI 3.1 REST Spec:** https://californiaresidentialcarefacility.com/openapi.json
- **XML Sitemap Index (Core + 58 Counties + 534 Cities + 7 Facility Shards):** https://californiaresidentialcarefacility.com/sitemap.xml
- **Health Check:** https://californiaresidentialcarefacility.com/health

---

## 4. Everyday Owner Playbook (Only the Commands You Actually Need)

### Check That Everything Is Healthy
1. Open https://californiaresidentialcarefacility.com/health — should return `"status": "ok"` and `"analytics_enabled": true`.
2. Check **GitHub → Actions → Daily California RCFE Data Sync** to confirm daily cloud syncs are green.
3. Check **PostHog → Activity / Insights** to see `mcp_tool_called`, `facility_viewed`, and `directory_searched` events rolling in.

### Connect to Claude.ai (Web or Mobile App)
1. In Claude, go to **Settings → Connectors → Add custom connector**.
2. Paste `https://californiaresidentialcarefacility.com/mcp` (leave OAuth blank).
3. Ask questions like:
   - *"Find licensed 6-bed senior care homes within 10 miles of Rocklin, CA with zero Type A citations."*
   - *"Which licensed facilities in Sacramento County accept Medi-Cal ALW? Compare the top 3."*
   - *"Check facility 312700311 — is it licensed and what Title 22 citations does it have?"*

### Run Locally on Your Mac (Optional Development)
```bash
cd /Users/luna/Dev/AgentRCFECatalog

# Start local dev server (reads DATABASE_URL from your gitignored .env)
npm run web:dev
# Open http://127.0.0.1:3000

# Run all automated unit & protocol tests (24 tests)
npm test

# Run the live 9-dimension quality, AEO & agent-discovery eval suite
npm run web:eval

# Push updated URLs to Bing & ChatGPT Search via IndexNow
npm run indexnow:submit -- --bootstrap

# Run a manual data sync immediately (bypassing local cache)
npm run sync -- --no-cache
```

### Deploy Code Changes to Production
Whenever you edit code and want it live on Cloudflare Workers:

```bash
cd /Users/luna/Dev/AgentRCFECatalog
npm run build && npm run typecheck && npm test
cd apps/web && npx wrangler deploy
```

### Manage Secrets Safely (Never Commit `.env`)
Secrets live in **two places** (never in Git):
- **Cloudflare Workers:** `cd apps/web && npx wrangler secret put DATABASE_URL` (or `POSTHOG_API_KEY`)
- **GitHub Actions:** Repo → **Settings → Secrets and variables → Actions** (`DATABASE_URL`, optional `ALERT_WEBHOOK_URL`)

---

## 5. What Each Folder in This Repo Does

```text
AgentRCFECatalog/
├── apps/
│   ├── web/              # The LIVE Cloudflare Worker: SSR pages, /facility/:id.md, /llms.txt,
│   │                     #   OpenAPI 3.1 REST API, XML sitemaps, PostHog tracker, AND unified /mcp
│   └── mcp/              # Core MCP tool definitions (shared by apps/web) + local stdio MCP server
├── packages/
│   ├── shared/           # Canonical facility JSON schema, normalization, Title 22 citation lookup,
│   │                     #   and California H&S Code § 1569.47 / ALW compliance guardrails
│   ├── db/               # Drizzle ORM + PostGIS schema, SQL migrations, Neon HTTP driver, and queries
│   └── pipeline/         # Daily CDSS CSV + DHCS ALW + US Census Geocoder sync engine & CLI
├── docs/                 # Open Knowledge Format (OKF) documentation bundle (start at docs/index.md)
├── .github/workflows/    # Automated daily cloud sync (daily-sync.yml)
├── scripts/              # Optional local macOS launchd scripts (not needed now that GitHub Actions runs daily)
├── neon.ts               # Neon project infrastructure config (linked to ancient-hat-91330618)
└── HANDOFF.md            # Up-to-date project status & next-step pickup notes
```

---

## 6. What's Done vs. What's Waiting (Product Roadmap)

- **Phase 1 — Data & Compliance Engine:** **Done & Running Daily** (`13,364` facilities, `13,037` geocoded, deterministic Title 22 notes, DHCS ALW matching, change-event auditing).
- **Phase 2 — Multi-Protocol Agent & Web Stack + Agent Discovery Boost:** **Done & Live in Production (v0.4.1)** (SSR web directory, 534 city pages, 3 live-data regulatory guides, `WebSite`+`Dataset`+`LocalBusiness`+`FAQPage` JSON-LD, `.md` mirrors + `Accept: text/markdown` negotiation across all hubs, `/llms.txt`, RFC 9727 `/.well-known/api-catalog`, SEP-2127 MCP Server Card, Official MCP Registry listing, automated daily IndexNow push for Bing & ChatGPT Search, OpenAPI 3.1, WebMCP, Remote `/mcp` with 3 curated prompts, PostHog analytics, sitemaps, `9/9` evals).
- **Phase 3 — Owner Claim Portal, Live Bed Openings & Reviews:** **Intentionally Paused Until Traction** — wait for PostHog to show which counties and facilities families & AI assistants query most, then build owner claiming targeted directly at that proven demand.
- **Phase 4 — Monetization (Compliant Tours, Operator SaaS, B2B API):** **Future** (all California H&S Code § 1569.47 & Medi-Cal ALW zero-fee guardrails are already encoded in `can_route_paid_leads`).

---

## 7. Deep-Dive Documentation (OKF Bundle)

Start at [`docs/index.md`](./docs/index.md) for the full structured documentation graph:
- [Product Vision & Architecture](./docs/product/vision-and-architecture.md)
- [Phased Roadmap](./docs/product/roadmap.md)
- [California Compliance Guardrails](./docs/domain/compliance-guardrails.md)
- [Canonical Facility Schema](./docs/data/canonical-facility-schema.md)
- [MCP Server Reference](./docs/data/mcp-server.md)
- [Web Directory, REST API & Evals](./docs/data/web-and-api.md)
- [Zero-Cost Production Go-Live Checklist](./docs/operations/go-live-checklist.md)
- [Agent Distribution & Traffic Playbook](./docs/operations/agent-distribution-kit.md)
