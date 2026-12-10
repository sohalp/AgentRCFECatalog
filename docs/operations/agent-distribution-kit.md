---
type: howto
title: Agent Distribution & Traffic Playbook (Zero-Cost Submission Kit)
description: Step-by-step zero-cost checklist and copy-pasteable descriptions to register AgentRCFECatalog with Google, Bing (ChatGPT Search), MCP directories, and developer/family communities.
status: active
updated: 2026-12-10
tags:
  - distribution
  - aeo
  - seo
  - mcp-registry
  - growth
  - posthog
provenance:
  source: https://california-rcfe-catalog.paulsohal.workers.dev
  verified_by: live-production-verification-v0.3.0
trust:
  level: authoritative
  stale_after: 2027-06-10
---

# Agent Distribution & Traffic Playbook (\$0 Submission Kit)

Everything technical is already live and verified on `https://california-rcfe-catalog.paulsohal.workers.dev` (v0.3.0):

- **534 California City Landing Pages** (`/cities`, `/city/:slug`) + `/sitemaps/cities.xml`
- **3 Live-Data California Regulatory Guides** (`/guides/:slug` + `.md` mirrors + `Article`/`FAQPage` JSON-LD)
- **SEP-2127 MCP Server Card** (`/.well-known/mcp/server-card.json` & `/.well-known/mcp.json`)
- **HTTP `Accept: text/markdown` Content Negotiation** with `Vary: Accept` and `Link` alternate headers
- **GitHub SEO Metadata** (`description`, `homepage`, and 9 discovery topics on `sohalp/AgentRCFECatalog`)

The remaining leverage is **~15 minutes of free, one-time manual submissions** (which require your Google/Microsoft/GitHub browser sign-in). Use the exact copy below.

---

## 1. Search Engines & AI Search Crawlers (Highest Passive Traffic)

> **Why Bing matters most for AI agents:** ChatGPT Search and Microsoft Copilot rely heavily on Bing's index, while Google AI Overviews and Gemini rely on Google Search Console. Submitting your sitemap to both gets all **13,364+ facility pages, 58 county pages, 534 city pages, and 3 regulatory guides** indexed rapidly.

### A. Google Search Console (3 minutes)
1. Go to https://search.google.com/search-console
2. Click **Add property** → **URL prefix** → enter `https://california-rcfe-catalog.paulsohal.workers.dev/`
3. Choose **HTML tag** verification (or if you add a custom domain later, DNS TXT).
4. Once verified, open **Sitemaps** in the left sidebar and submit:
   - `https://california-rcfe-catalog.paulsohal.workers.dev/sitemap.xml`
5. Use **URL Inspection** → **Request Indexing** on 4 priority seed URLs:
   - `https://california-rcfe-catalog.paulsohal.workers.dev/`
   - `https://california-rcfe-catalog.paulsohal.workers.dev/cities`
   - `https://california-rcfe-catalog.paulsohal.workers.dev/city/rocklin`
   - `https://california-rcfe-catalog.paulsohal.workers.dev/guides/type-a-vs-type-b-citations`

### B. Bing Webmaster Tools (3 minutes — powers ChatGPT Search)
1. Go to https://www.bing.com/webmasters
2. Sign in and import from Google Search Console (1-click) or add `https://california-rcfe-catalog.paulsohal.workers.dev/`.
3. Under **Sitemaps**, submit:
   - `https://california-rcfe-catalog.paulsohal.workers.dev/sitemap.xml`

---

## 2. Public MCP Directories & Registries (Direct AI Agent Traffic)

Register your public, zero-auth Streamable HTTP Remote MCP endpoint so Claude, Cursor, Windsurf, and ChatGPT users discover it natively.

### Canonical Metadata (Copy & Paste)
- **Server Name:** `California RCFE Catalog`
- **Registry ID:** `dev.workers.paulsohal/california-rcfe-catalog`
- **Remote MCP URL (Streamable HTTP):** `https://california-rcfe-catalog.paulsohal.workers.dev/mcp`
- **MCP Server Card (SEP-2127):** `https://california-rcfe-catalog.paulsohal.workers.dev/.well-known/mcp/server-card.json`
- **GitHub Repository:** `https://github.com/sohalp/AgentRCFECatalog`
- **Homepage / Docs:** `https://california-rcfe-catalog.paulsohal.workers.dev`
- **Authentication:** None (100% free public California state regulatory data)
- **Short Description (1 sentence):**
  > Free, deterministic MCP server for all 13,364+ California Residential Care Facilities for the Elderly (RCFEs) — daily CDSS licensing, Title 22 Type A/B citations, PostGIS radius search, and DHCS Medi-Cal ALW eligibility.
- **Long Description:**
  > California RCFE Catalog gives AI assistants deterministic access to every Residential Care Facility for the Elderly (RCFE) licensed by the California Department of Social Services (CDSS CCLD), enriched daily with DHCS Medi-Cal Assisted Living Waiver (ALW) rosters and PostGIS coordinates. Exposes 4 read-only tools (`search_rcfes`, `get_facility_profile`, `compare_rcfes`, `get_california_rcfe_stats`) with built-in California Health & Safety Code § 1569.47 and Federal Anti-Kickback guardrails. Zero API key required.

### Where to Submit (Free, ~5 minutes total)
1. **Smithery** — https://smithery.ai/new (Submit GitHub repo `https://github.com/sohalp/AgentRCFECatalog` or remote Streamable HTTP URL `https://california-rcfe-catalog.paulsohal.workers.dev/mcp`)
2. **Glama** — https://glama.ai/mcp/servers/add (Paste GitHub repo URL `https://github.com/sohalp/AgentRCFECatalog`)
3. **PulseMCP** — https://www.pulsemcp.com/submit (Paste GitHub repo + remote URL)
4. **Official MCP Registry** — https://registry.modelcontextprotocol.io (Follow publisher verification via GitHub `io.github.sohalp/california-rcfe-catalog` or domain DNS once you attach a custom domain)
5. **`awesome-mcp-servers` PR** — https://github.com/punkpeye/awesome-mcp-servers (Add one bullet under **Healthcare / Public Data**):
   ```markdown
   - [sohalp/AgentRCFECatalog](https://github.com/sohalp/AgentRCFECatalog) ☁️ - Remote MCP server and deterministic directory for all 13,364+ California Residential Care Facilities for the Elderly (RCFEs) with daily CDSS Title 22 citations, PostGIS radius search, and Medi-Cal ALW status (`https://california-rcfe-catalog.paulsohal.workers.dev/mcp`).
   ```

---

## 3. High-Signal Community Launch Posts (Zero-Hype, Authentic Copy)

### A. `r/mcp` & `r/ClaudeAI`
**Title:** `I built a free Remote MCP server for all 13,364+ California senior care homes (CDSS licensing, Title 22 citations & Medi-Cal ALW)`

**Body:**
> Looking up California assisted living and 6-bed board-and-care (RCFE) inspection records on the state portal is painful, and general LLMs often hallucinate license status or miss probation flags.
>
> I put together a 100% free, no-auth Remote MCP server synced daily from California CDSS CCLD and DHCS Medi-Cal Assisted Living Waiver (ALW) data, backed by PostGIS:
>
> - **Remote MCP URL (Streamable HTTP):** `https://california-rcfe-catalog.paulsohal.workers.dev/mcp`
> - **Web Directory & Guides:** `https://california-rcfe-catalog.paulsohal.workers.dev`
> - **Open Source:** `https://github.com/sohalp/AgentRCFECatalog`
>
> **Tools included:**
> - `search_rcfes` — radius search by city/ZIP/lat-lng, max bed capacity (e.g. 6-bed homes), zero Type A citations, Medi-Cal ALW filter, license status
> - `get_facility_profile` — full Title 22 citation breakdown (deterministic statute lookups, not LLM summaries) + CDSS provenance URL
> - `compare_rcfes` — side-by-side safety comparison of up to 5 facilities
> - `get_california_rcfe_stats` — live statewide or county breakdown
>
> Example prompt once connected: *"Find licensed 6-bed board-and-care homes within 10 miles of Rocklin, CA with zero Type A citations, and compare the top 3."*
>
> Feedback welcome — especially from anyone navigating elder care in California or testing SEP-2127 Server Cards (`/.well-known/mcp/server-card.json`) and `Accept: text/markdown` content negotiation.

### B. `r/AgingParents` (Family-Focused, Pure Public Utility)
**Title:** `Free tool I built to search California assisted living & 6-bed board-and-care inspection records without lead-gen popups`

**Body:**
> If you're researching senior care in California, the official CDSS lookup tool is accurate but hard to filter by radius, 6-bed board-and-care vs. large assisted living, Medi-Cal Assisted Living Waiver (ALW), or Type A citations. And most commercial directories gate everything behind phone-number lead forms.
>
> I built a free, no-ads, no-login directory synced daily from California CDSS and DHCS public records:
> - Browse by city (534 CA cities): https://california-rcfe-catalog.paulsohal.workers.dev/cities
> - Guide to Type A vs. Type B citations: https://california-rcfe-catalog.paulsohal.workers.dev/guides/type-a-vs-type-b-citations
> - Guide to Medi-Cal ALW: https://california-rcfe-catalog.paulsohal.workers.dev/guides/medi-cal-assisted-living-waiver-alw
>
> Every listing links directly back to the official CDSS facility record and clearly flags Probation or Closed licenses. Hope it saves a few families some stress.

### C. Show HN (`news.ycombinator.com/submit`)
**Title:** `Show HN: California RCFE Catalog – Agent-native directory and MCP server on $0 cloud`

**Body (comment immediately after posting):**
> Hi HN — I built a public, deterministic directory, REST API, and Remote MCP server for all 13,364+ California Residential Care Facilities for the Elderly (RCFEs) running permanently on $0/month (Cloudflare Workers + Neon PostGIS + GitHub Actions daily CDSS/DHCS sync).
>
> Technical details that might be interesting:
> - **Zero-JS SSR HTML + `Accept: text/markdown` content negotiation**: Requesting `/facility/312700311` with `Accept: text/markdown` (or appending `.md`) returns a compact Markdown dossier (~82.7% smaller than HTML) with `Vary: Accept` and `Link: rel="alternate"` headers.
> - **SEP-2127 MCP Server Card**: Auto-discovery at `/.well-known/mcp/server-card.json` pointing to stateless Streamable HTTP `POST /mcp`.
> - **Deterministic Title 22 compliance notes**: Rather than summarizing citations with an LLM, California Title 22 / H&S Code sections map deterministically from raw CDSS codes, with hard statutory blocks (`can_route_paid_leads: false`) on non-Licensed and Medi-Cal ALW facilities.
> - **Real state CSV quirks**: CDSS exports variable-width CSVs (38–849 columns per row) with unescaped interior quotes; DHCS ALW uses non-unique organizational NPIs rather than CDSS facility numbers.
>
> Live site: https://california-rcfe-catalog.paulsohal.workers.dev  
> Repo: https://github.com/sohalp/AgentRCFECatalog

---

## 4. Measuring Demand in PostHog (When to Trigger Phase 3)

Open your PostHog US Cloud dashboard (`https://us.posthog.com`) and create 4 saved Insights using your live events:

1. **AI Agent Traffic by Platform:** Breakdown `mcp_tool_called`, `facility_viewed`, `city_viewed`, and `guide_viewed` by property `ai_agent_family` (`claude`, `openai`, `perplexity`, `browser_human`, etc.).
2. **Top Searched Cities & Counties:** Breakdown `city_viewed` by `city` and `directory_searched` by `county` / `city`.
3. **Top Viewed Facilities:** Breakdown `facility_viewed` by `cdss_facility_number` (shows exact facilities families and agents care about most).
4. **Protocol Mix:** Breakdown `facility_viewed` by `channel` (`html`, `markdown`, `api`, `mcp`).

> **Phase 3 Trigger:** Once PostHog shows consistent weekly queries in a single metro (e.g., Placer/Sacramento County), use the top-queried `cdss_facility_number` list to prioritize outreach for the "Claim Your Facility" live bed-availability portal.

## Related Documents

- [Zero-Cost Production Go-Live Checklist](./go-live-checklist.md)
- [California RCFE Web Directory, REST API & Agent Mirrors](../data/web-and-api.md)
- [California RCFE MCP Server](../data/mcp-server.md)
