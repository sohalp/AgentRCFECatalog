# Knowledge Bundle Changelog

Chronological log of structural additions, updates, and attestations to the AgentRCFECatalog OKF documentation bundle.

## 2026-12-07

- **Created** initial OKF product documentation bundle covering Product (`product/`), California RCFE Domain & Compliance (`domain/`), Data Architecture & Pipeline (`data/`), and Operations (`operations/`).
- **Attested** Phase 1 live statewide totals (`13,362` CDSS facilities, `101,773` inspections, `60,090` citations, `27,869` complaints, `1,221` DHCS ALW locations / `1,090` matched ALW RCFEs, `13,034` geocoded facilities statewide = **97.5%** PostGIS coverage at \$0) and documented verified upstream CSV quirks in [Ingestion Pipeline](./data/ingestion-pipeline.md).
- **Recorded** strict \$0 local-first operational baseline and active daily macOS `launchd` schedule (`com.agentrcfecatalog.daily-sync`, 06:00 local time) in [Local Zero-Cost Runbook](./operations/local-zero-cost-runbook.md).
- **Added** Phase 2A MCP server reference ([California RCFE MCP Server](./data/mcp-server.md)) after verifying all 4 read-only MCP tools and 2 resources across 5 live Golden Scenarios over both `stdio` and Streamable HTTP transports.
- **Added** Phase 2B web directory, REST API, and eval suite reference ([California RCFE Web Directory & REST API](./data/web-and-api.md)) after passing all `19/19` Vitest tests and `6/6` live Phase 2B evals (`82.8%` Markdown token savings, `2–63ms` warm latency, `0` AI-slop tokens).
- **Prepared** \$0 cloud production deployment: unified `POST /mcp` into `apps/web`, added Neon HTTP Drizzle driver (`@rcfe/db/neon`), privacy-safe PostHog analytics (`ctx.waitUntil()`), `robots.txt`, paginated XML sitemaps, `wrangler.jsonc` (`301 KiB` gzipped dry-run), expanded evals (`7/7`), and added [Zero-Cost Production Go-Live Checklist](./operations/go-live-checklist.md).

## 2026-12-10

- **Shipped & Verified** Agent Discovery, AEO & Traffic Optimization (`v0.3.0`) live on Cloudflare Workers at custom domain `https://rcfe.seniorshomesafetychecklist.com` (`workers_dev: false`, `310.06 KiB` gzipped):
  - Added **534 California City Landing Pages** (`/cities`, `/city/:slug`) + `/sitemaps/cities.xml` with `CollectionPage` + `FAQPage` JSON-LD.
  - Added **3 Live-Data California Regulatory Guides** (`/guides`, `/guides/:slug`, `.md` mirrors, `Article` + `FAQPage` JSON-LD).
  - Added **SEP-2127 MCP Server Card** (`/.well-known/mcp/server-card.json` & `/.well-known/mcp.json`) and **HTTP `Accept: text/markdown` content negotiation** (`Vary: Accept`, `Link` alternate header) on facility and guide routes.
  - Expanded automated verification to **21/21 Vitest tests** and **8/8 live evals** against Neon (`13,364` live California RCFEs).
  - Optimized GitHub repository SEO metadata (`sohalp/AgentRCFECatalog`) and added [Agent Distribution & Traffic Playbook](./operations/agent-distribution-kit.md).
- **Shipped & Published** Agent Discovery & Indexing Boost (`v0.4.0`, `312.71 KiB` gzipped, `24/24` Vitest tests, `9/9` live Neon evals):
  - **Published Official MCP Registry listing:** `com.seniorshomesafetychecklist.rcfe/california-rcfe-catalog@0.4.0` live (`status: "active"`) at `https://registry.modelcontextprotocol.io/v0/servers?search=california-rcfe-catalog` via HTTP Ed25519 domain verification (`/.well-known/mcp-registry-auth`).
  - **Enabled Automated IndexNow Push (Bing & ChatGPT Search):** Pushed `1,094` priority URLs (`HTTP 200 OK`) and wired daily delta notifications (`npm run indexnow:submit`) into `.github/workflows/daily-sync.yml`.
  - **Completed 2026 Machine-Discovery Stack:** Added RFC 9727 `/.well-known/api-catalog`, RFC 8288 homepage `Link` headers, `Schema.org/Dataset` JSON-LD, `Content-Signal: search=yes, ai-input=yes, ai-train=yes` + 14 AI crawlers in `/robots.txt`, `.md` + `Accept: text/markdown` negotiation on `/`, `/city/:slug`, and `/county/:slug`, plus 3 curated MCP Prompts and `canonical_url` citations in `@rcfe/mcp`.

## 2026-12-12

- **Migrated Primary Domain to `https://californiaresidentialcarefacility.com` (`v0.4.1`):**
  - Activated free Cloudflare zone `californiaresidentialcarefacility.com` (`johnny.ns.cloudflare.com`, `naomi.ns.cloudflare.com`), configured custom domains for apex, `www.` (`301` → apex), and legacy `rcfe.seniorshomesafetychecklist.com` (`301` → apex for GET/HEAD).
  - Published **`com.californiaresidentialcarefacility/california-rcfe-catalog@0.4.1`** live (`status: "active"`) to the Official MCP Registry (`registry.modelcontextprotocol.io`), updated GitHub repo homepage, and pushed `californiaresidentialcarefacility.com` URLs via IndexNow.
