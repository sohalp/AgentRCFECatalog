# California RCFE Catalog (`AgentRCFECatalog`)

An open, deterministic web directory, REST API, and Remote MCP server covering all **13,380+ California Residential Care Facilities for the Elderly (RCFEs)** — synced daily from California state agencies (CDSS CCLD & DHCS Medi-Cal ALW) and built to run permanently on **\$0/month** cloud free tiers.

**Live Directory & Remote MCP:** https://californiaresidentialcarefacility.com  
**Official MCP Registry:** `com.californiaresidentialcarefacility/california-rcfe-catalog`

---

## Highlights

- **Verified California Regulatory Data:** Daily automated sync of all licensed, pending, probation, and closed California RCFEs from CDSS CCLD, enriched with DHCS Medi-Cal Assisted Living Waiver (ALW) rosters and 97.5% statewide PostGIS geocoding via the US Census Batch Geocoder.
- **Deterministic Compliance Guardrails:** Plain-English Title 22 / Health & Safety Code citation notes mapped deterministically from official statute codes (never LLM-generated), with hard statutory referral guardrails (`can_route_paid_leads: false`) on Medi-Cal ALW and non-Licensed facilities under CA H&S Code § 1569.47.
- **Accessible Data Visuals (Zero Bloat):**
  - **[California Senior Care Data Atlas (`/insights`)](https://californiaresidentialcarefacility.com/insights):** Interactive 58-county California SVG choropleth map (Homes, Beds, Medi-Cal ALW coverage, Zero Type A rate), Homes vs. Beds size split, statewide Type A distribution, and Top 10 most cited Title 22 regulations with tour questions.
  - **Facility Peer Benchmarks & Timelines (`/facility/:id`):** Same-county size-tier (`1–6 beds` vs. `7+ beds`) compliance benchmarks and 2-lane chronological CDSS inspection & complaint timelines.
  - **Neighborhood Pin Maps & Side-by-Side Matrix (`/compare`):** On-demand neighborhood maps on search/city/county pages and shareable comparison URLs for up to 5 facilities.
- **Agent-Native Multi-Protocol Surface:**
  - Stateless Streamable HTTP Remote MCP Server (`POST /mcp`) exposing 4 tools (`search_rcfes`, `get_facility_profile`, `compare_rcfes`, `get_california_rcfe_stats`), 2 resources, and 3 curated prompts.
  - `Accept: text/markdown` content negotiation + `.md` mirrors across `/facility/:id`, `/city/:slug`, `/county/:slug`, `/guides/:slug`, `/insights`, and `/compare` (~90% smaller than HTML).
  - SEP-2127 MCP Server Card (`/.well-known/mcp/server-card.json`), RFC 9727 API Catalog (`/.well-known/api-catalog`), OpenAPI 3.1 (`/openapi.json`), and `/llms.txt`.

---

## Connect to Claude.ai (Web or Mobile)

No API key or OAuth login required:

1. In Claude, open **Settings → Connectors → Add custom connector**.
2. Enter `https://californiaresidentialcarefacility.com/mcp` (leave OAuth fields blank).
3. Try prompts such as:
   - *"Find licensed 6-bed board-and-care homes within 10 miles of Rocklin, CA with zero Type A citations, and compare the top 3."*
   - *"Which licensed facilities in Sacramento County accept Medi-Cal ALW?"*
   - *"Check California RCFE 312700311 — is it actively licensed, and what Title 22 citations does it have?"*

---

## Live Endpoints

| Surface | URL |
| --- | --- |
| **Directory & Radius Search** | https://californiaresidentialcarefacility.com/ |
| **Data Atlas (58-County Map & Citations)** | https://californiaresidentialcarefacility.com/insights |
| **Side-by-Side Comparison** | https://californiaresidentialcarefacility.com/compare |
| **534 California Cities** | https://californiaresidentialcarefacility.com/cities |
| **All 58 California Counties** | https://californiaresidentialcarefacility.com/counties |
| **Regulatory Guides** | https://californiaresidentialcarefacility.com/guides |
| **Remote MCP Endpoint** | https://californiaresidentialcarefacility.com/mcp |
| **MCP Server Card (SEP-2127)** | https://californiaresidentialcarefacility.com/.well-known/mcp/server-card.json |
| **OpenAPI 3.1 Specification** | https://californiaresidentialcarefacility.com/openapi.json |
| **Agent Index (`/llms.txt`)** | https://californiaresidentialcarefacility.com/llms.txt |

---

## Architecture (\$0 Cloud Stack)

```mermaid
flowchart LR
    CA["California Public Data ($0)\nCDSS CSV + DHCS ALW + US Census"] --> GHA["GitHub Actions\nDaily Sync (13:00 UTC)"]
    GHA --> DB[("PostgreSQL + PostGIS\n(Neon Free Tier)")]
    DB --> Worker["Cloudflare Worker (apps/web)\nWeb SSR + Markdown + REST + /mcp"]
    Worker --> Humans["Families & Search Engines\n/, /insights, /compare, /cities, /facility/:id"]
    Worker --> Agents["AI Assistants & MCP Clients\n/mcp, /.well-known/mcp/server-card.json, .md"]
```

### Repository Structure

```text
AgentRCFECatalog/
├── apps/
│   ├── web/              # Unified Cloudflare Worker: SSR pages, SVG visuals, .md mirrors,
│   │                     #   OpenAPI 3.1 REST API, XML sitemaps, and Streamable HTTP /mcp
│   └── mcp/              # Shared MCP tool/resource/prompt definitions + local stdio transport
├── packages/
│   ├── shared/           # Canonical Zod schemas, normalization, deterministic Title 22 lookup,
│   │                     #   and CA H&S Code § 1569.47 / ALW compliance guardrails
│   ├── db/               # Drizzle ORM + PostGIS schema, migrations, Neon HTTP driver, queries
│   └── pipeline/         # Daily CDSS CSV + DHCS ALW + US Census Geocoder sync engine & CLI
├── docs/                 # Open Knowledge Format (OKF) documentation bundle (start at docs/index.md)
└── .github/workflows/    # Automated daily cloud sync (daily-sync.yml)
```

---

## Local Development & Verification

Requires Node.js 20+ and Docker (for local PostGIS), or a free Neon PostgreSQL connection string in `.env`.

```bash
cp .env.example .env
npm install

# Start local PostGIS and run migrations
npm run db:up
npm run db:migrate

# Sync live California CDSS + DHCS data and geocode facilities
npm run sync

# Build, typecheck, and run unit tests
npm run build && npm run typecheck && npm test

# Start the unified Web + REST + MCP server locally (http://127.0.0.1:3000)
npm run web:dev

# Run the 12-dimension live accuracy, AEO, accessibility, and latency eval suite
npm run web:eval
```

### Deploying to Cloudflare Workers

```bash
cd apps/web
npx wrangler secret put DATABASE_URL
# Optional privacy-safe analytics:
npx wrangler secret put POSTHOG_API_KEY
npx wrangler deploy
```

---

## Documentation

Browse the structured documentation bundle starting at [`docs/index.md`](./docs/index.md):

- [Product Vision & Architecture](./docs/product/vision-and-architecture.md)
- [California Compliance Guardrails](./docs/domain/compliance-guardrails.md)
- [Canonical Facility Schema](./docs/data/canonical-facility-schema.md)
- [MCP Server Reference](./docs/data/mcp-server.md)
- [Web Directory, REST API & Evals](./docs/data/web-and-api.md)
- [Zero-Cost Production Go-Live Checklist](./docs/operations/go-live-checklist.md)
