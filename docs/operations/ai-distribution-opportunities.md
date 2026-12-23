# 2026 AI & Agent Distribution Playbook — California RCFE Catalog

**Production Domain:** `https://californiaresidentialcarefacility.com`  
**Remote MCP Endpoint:** `https://californiaresidentialcarefacility.com/mcp` (Streamable HTTP, no auth required, read-only public state data)  
**MCP Apps UI Resource:** `ui://rcfe/catalog-app.html` (`text/html;profile=mcp-app`, SEP-1865 — works in ChatGPT, Claude, and Antigravity)  
**Discovery Cards:** `/.well-known/mcp/server-card.json` · `/.well-known/agent-card.json` · `/.well-known/api-catalog` · `/openapi.json` · `/llms.txt`

---

## Why This Matters Right Now

Families searching for California senior care do not browse 10 blue links anymore — they ask ChatGPT, Claude, Gemini, and Perplexity high-intent, multi-constraint questions like:

> *"Find licensed 6-bed board-and-care homes within 10 miles of Rocklin, CA with zero Type A citations that accept Medi-Cal ALW."*

In 2026, major AI platforms shifted from passive web search to **proactive in-chat app & connector recommendations** powered by **Remote MCP** and **MCP Apps Interactive UI (SEP-1865)**. Because `californiaresidentialcarefacility.com` is read-only, free, account-free, deterministic, and synced daily from official CDSS CCLD + DHCS rosters, it is a textbook fit for every major AI directory.

---

## Priority Tier 1 — Submit Immediately (Highest Traffic & Leverage)

### 1. OpenAI ChatGPT Apps Directory (Proactive In-Chat Recommendations)

ChatGPT recommends verified Apps inline when a user's prompt matches an app's tools and renders our CA.gov Oceanside interactive MCP App widget (`ui://rcfe/catalog-app.html`) directly inside the conversation.

#### What Is Already Shipped in Code
- Streamable HTTP MCP server at `https://californiaresidentialcarefacility.com/mcp` (`v0.5.0`).
- All 4 tools upgraded to `server.registerTool(...)` with human-readable `title`, explicit `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false`, trigger-focused descriptions, and `structuredContent`.
- Interactive **MCP Apps UI** (`@modelcontextprotocol/ext-apps`, `ui://rcfe/catalog-app.html`) linked to `search_rcfes`, `get_facility_profile`, and `compare_rcfes` with live filter chips (Zero Type A, Medi-Cal ALW, 1–6 Beds), one-click dossier drilldown, and side-by-side compare matrix.
- Public legal & support URLs required for App Directory review:
  - Privacy Policy: `https://californiaresidentialcarefacility.com/privacy`
  - Terms of Use: `https://californiaresidentialcarefacility.com/terms`
  - Support: `https://californiaresidentialcarefacility.com/support`
- Built-in domain verification endpoint: `https://californiaresidentialcarefacility.com/.well-known/openai-apps-challenge` (reads Cloudflare Worker secret `OPENAI_APPS_CHALLENGE`).

#### Manual Submission Steps (10 Minutes)
1. Go to **OpenAI Platform (`https://platform.openai.com/apps`)** with an organization-verified account.
2. Create a new ChatGPT App pointing to:
   - **MCP Server URL:** `https://californiaresidentialcarefacility.com/mcp`
   - **Auth:** None (public read-only government licensing catalog)
   - **Privacy Policy:** `https://californiaresidentialcarefacility.com/privacy`
   - **Terms of Use:** `https://californiaresidentialcarefacility.com/terms`
   - **Support URL:** `https://californiaresidentialcarefacility.com/support`
3. Copy the domain-verification token OpenAI gives you and set it on Cloudflare Workers:
   ```bash
   cd apps/web
   npx wrangler secret put OPENAI_APPS_CHALLENGE
   ```
   Verify immediately:
   ```bash
   curl -fsS https://californiaresidentialcarefacility.com/.well-known/openai-apps-challenge
   ```
4. Click **Verify Domain** in OpenAI Platform.
5. Test inside ChatGPT Developer Mode, then submit with the **positive & negative evaluation prompts** below.

#### Ready-to-Paste Review Evaluation Prompts
**Positive Trigger Prompts (SHOULD invoke California RCFE Catalog):**
1. *"Find actively licensed 6-bed board-and-care homes within 10 miles of Rocklin, CA with zero Type A citations."*
2. *"Check California RCFE license #312700311 — is it actively licensed, and what Title 22 citations does it have?"*
3. *"Compare California senior care homes 312700311 and 347000111 side by side on Medi-Cal ALW eligibility and inspection history."*
4. *"How many actively licensed assisted living homes and Medi-Cal ALW facilities are in Placer County, California?"*
5. *"Which licensed senior care homes in Sacramento County accept the Medi-Cal Assisted Living Waiver (ALW) and have zero Type A citations?"*

**Negative Boundary Prompts (SHOULD NOT invoke California RCFE Catalog):**
1. *"Find top-rated assisted living facilities in Austin, Texas."* (Out of state — California only)
2. *"What are the Medicare Part B deductibles for 2026?"* (Federal insurance policy, not California RCFE records)
3. *"Recommend skilled nursing facilities (SNFs) in San Diego with a 5-star CMS rating."* (SNFs are licensed by CDPH, not CDSS RCFEs)

---

### 2. Official MCP Registry (`registry.modelcontextprotocol.io`)

Publishing to the Official MCP Registry is a force multiplier because **VS Code, Cursor, Claude, GitHub, Smithery, PulseMCP, and Glama** ingest it automatically.

#### What Is Already Shipped in Code
- Root manifest [`server.json`](../../server.json) (`v0.5.0`, namespace `com.californiaresidentialcarefacility/california-rcfe-catalog`).
- HTTP domain proof endpoint at `https://californiaresidentialcarefacility.com/.well-known/mcp-registry-auth` (backed by `MCP_REGISTRY_AUTH_PUBLIC_KEY`).
- SEP-2127 Server Card at `/.well-known/mcp/server-card.json` and `/.well-known/mcp.json`.

#### Publish / Refresh Command
```bash
# Publish v0.5.0 with the interactive MCP Apps UI + updated tool annotations
mcp-publisher login http --domain californiaresidentialcarefacility.com --private-key "$MCP_REGISTRY_PRIVATE_KEY"
mcp-publisher publish
```

---

### 3. Anthropic Claude Connectors Directory (`claude.ai/directory`)

Claude now renders **SEP-1865 MCP Apps UI (`ui://rcfe/catalog-app.html`)** natively alongside our read-only MCP tools!

#### Key Nuance & Steps
- **Instant Custom Connector (works today for any user):** Any Claude Pro/Max/Team user can add `https://californiaresidentialcarefacility.com/mcp` directly under **Settings → Connectors → Add custom connector** (zero auth setup).
- **Public Claude Connectors Directory Submission:** Submit via Anthropic's Connectors Directory portal (`https://claude.ai/directory/manage` or Anthropic's submission form). Note: Anthropic's public directory review emphasizes:
  - HTTPS Streamable HTTP transport (shipped).
  - Read-only annotations (`readOnlyHint: true`, `destructiveHint: false`) (shipped).
  - Clear privacy policy, terms of use, and support contact (shipped at `/privacy`, `/terms`, `/support`).
  - Verify whether Anthropic requires optional OAuth 2.1 metadata even for public connectors at submission time — if so, add a lightweight public-client OAuth or keep the zero-auth path if allowed for open-data connectors.

---

### 4. High-Authority Third-Party MCP Directories (15 Minutes Total, High SEO + Agent Referral Value)

Submit `https://californiaresidentialcarefacility.com/mcp` and `https://github.com/sohalp/AgentRCFECatalog` to:
1. **Glama (`glama.ai/mcp/servers`)** — strong Google ranking for MCP server discovery; auto-grades security & schema quality.
2. **PulseMCP (`pulsemcp.com/servers`)** — widely tracked by enterprise AI builders and newsletters.
3. **Smithery (`smithery.ai`)** — indexes remote HTTP MCP servers with live tool inspection.
4. **MCP.so (`mcp.so`)** — high-traffic consumer & developer MCP catalog.
5. **Awesome MCP Servers PR (`github.com/punkpeye/awesome-mcp-servers` & `github.com/modelcontextprotocol/servers`)** — permanent backlink + LLM training corpus visibility.

---

## Priority Tier 2 — Emerging 2026 Browser & Multi-Agent Standards (Already Wired!)

### 5. Chrome WebMCP (`navigator.modelContext` + Declarative HTML Forms)
Chrome 146+ lets browser-embedded AI agents discover and execute structured tools right on the web page without brittle DOM scraping.
- **Imperative WebMCP:** Already active in `apps/web/src/agent/webmcp.ts` (`navigator.modelContext.registerTool` + `<script type="application/webmcp+json">`).
- **Declarative WebMCP:** Now active on the homepage `<form>` (`toolname="search_california_rcfes"` and `tooldescription="..."`).
- **Next optional step:** Add `toolparamdescription` attributes to individual inputs (`city`, `zip`, `radius_miles`, `zero_type_a`, `alw_only`) once Chrome stabilizes declarative parameter schemas.

### 6. Google A2A (Agent-to-Agent Protocol) & Gemini / Copilot Enterprise Routers
- Shipped **`/.well-known/agent-card.json`** (and legacy `/.well-known/agent.json`) advertising all 4 deterministic skills, examples, MCP extension URI, and legal/support links.
- Linked from `/.well-known/mcp/server-card.json` and the site footer.
- **Next opportunity:** Register on **Microsoft Copilot Studio** (supports remote Streamable HTTP MCP servers directly) and **Google Vertex AI Agent Engine / Gemini Enterprise** catalogs when public self-serve directories open.

### 7. AI Search Engine Citation Optimization (Perplexity, ChatGPT Search, Google AI Overviews, Applebot)
- Already live:
  - Zero-JS SSR HTML + `LocalBusiness`/`MedicalBusiness`/`FAQPage`/`Dataset`/`Article` JSON-LD on 13,380+ facility pages, city pages, county pages, `/insights`, and 3 regulatory guides.
  - `Accept: text/markdown` content negotiation + `.md` mirrors cutting token cost by >60%.
  - `robots.txt` explicitly welcoming `OAI-SearchBot`, `ChatGPT-User`, `Claude-User`, `PerplexityBot`, `Googlebot`, `Applebot`, and `DuckAssistBot` while blocking noisy SEO scrapers.
  - Daily **IndexNow** pings for Bing / Copilot / DuckDuckGo freshness.
- **High-leverage content addition:** Add `/counties` and top-50 California city pages to **Google Search Console** & **Bing Webmaster Tools** monitoring and publish a monthly *"California RCFE Safety & Medi-Cal ALW Snapshot"* press note linking to `/insights` (attracts authoritative `.gov` / `.org` / local journalism links that dramatically boost AI Overview citations).

---

## Priority Tier 3 — Distribution & Data Moats (Highest Long-Term Defensibility)

### 8. Social & Family Sharing Previews (Open Graph + Twitter Cards — Shipped!)
Adult children researching care for an aging parent almost always share links in **iMessage, WhatsApp, Slack, and email** with siblings.
- Shipped dynamic `og:title`, `og:description`, `og:url`, `og:type`, and `twitter:card` tags on every facility dossier, city/county page, `/compare`, `/insights`, guides, and legal pages.
- **Next quick win:** Generate a lightweight dynamic SVG/PNG social card endpoint (or static CA.gov Oceanside `og:image` banner) so shared facility and `/compare?ids=...` links display rich preview cards in iMessage and WhatsApp.

### 9. Institutional Civic Distribution (Zero-CAC, High-Trust Backlinks)
Reach out with a 3-sentence non-commercial email (highlighting `$0` fee, zero lead selling, daily CDSS sync, and Medi-Cal ALW filter) to:
- **California Aging and Disability Resource Connections (ADRCs)** & **Area Agencies on Aging (AAAs)** across the 33 PSA regions.
- **California Long-Term Care Ombudsman** local county chapters (who frequently advise families on checking Title 22 Type A/B citations before placement).
- **Hospital Discharge Planners & Geriatric Care Managers** (promote `/compare?ids=...` printable/shareable dossiers and the zero-cost Medi-Cal ALW filter).

### 10. Phase 3 Data Moat: Verified Live Open-Bed Inventory
Right now, CDSS tells families **who is licensed and safe**, but *nobody* has open, non-brokered **real-time open-bed availability and monthly rate bands** for California's 6,500+ small 1–6 bed board-and-care homes.
- The inbound owner claim funnel (`/facility/:id/claim`) is already live.
- Once verified operators report live open beds and care specialties (memory care, hospice waiver, non-ambulatory beds), expose `open_beds_only: true` as a filter on `search_rcfes` — at that point, ChatGPT and Claude will have **no substitute** for California RCFE Catalog when a family asks *"who actually has an open bed near Roseville this week?"*
