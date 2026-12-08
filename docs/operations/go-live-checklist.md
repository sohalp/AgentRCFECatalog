---
type: howto
title: Zero-Cost Production Go-Live Checklist (Cloudflare Workers + Neon + GitHub Actions + PostHog)
description: Exact 10-minute step-by-step launch guide to deploy the unified California RCFE Web Directory and Remote MCP Server permanently at $0/month.
status: active
updated: 2026-12-08
tags:
  - operations
  - deployment
  - cloudflare-workers
  - neon
  - posthog
  - zero-cost
provenance:
  source: apps/web/wrangler.jsonc, apps/web/src/worker.ts, .github/workflows/daily-sync.yml
  verified_by: wrangler-dry-run-301kib-and-7-of-7-evals
trust:
  level: authoritative
  stale_after: 2027-06-08
---

# Zero-Cost Production Go-Live Checklist (\$0/Month)

This checklist deploys **one unified always-on edge URL** serving the SSR web directory (`/`), facility dossiers (`/facility/{id}`), Markdown mirrors (`/facility/{id}.md`), `/llms.txt`, `/openapi.json`, `/api/v1/*`, XML sitemaps (`/sitemap.xml`), **and** the Remote MCP Server (`/mcp`) at **\$0/month** with no credit card required.

## Free-Tier Stack Budget

| Component | Free Tier Allowance | Our Actual Usage | Cost |
| --- | --- | --- | --- |
| **Neon PostgreSQL (PostGIS)** | 0.5 GB storage, auto-scale to 0 | ~40 MB (`13,362` facilities) | \$0 |
| **Cloudflare Workers** | 100,000 req/day, 3 MiB gzipped | `301 KiB` gzipped, CDN cached | \$0 |
| **GitHub Actions** | Unlimited (public) / 2,000 min/mo (private) | ~30 min/mo (`1 min/day`) | \$0 |
| **PostHog Cloud** | 1,000,000 events/month | MCP + Web + API analytics | \$0 |

---

## Step 1: Create Free Neon PostgreSQL Database (2 min)

1. Sign up free at https://neon.tech (no credit card required).
2. Create a project named `california-rcfe-catalog` in **US West (Oregon `us-west-2`)** — closest to California users.
3. Copy your pooled/direct Postgres connection string (`postgres://...sslmode=require`).
4. Push the schema and seed all `13,362` California RCFEs + `1,090` ALW homes + statewide Census geocoding from your Mac:

```bash
cd /Users/luna/Dev/AgentRCFECatalog
DATABASE_URL="postgres://<YOUR_NEON_URL>" npm run db:migrate
DATABASE_URL="postgres://<YOUR_NEON_URL>" npm run sync -- --counties=ALL
```

*(Initial statewide load + geocoding takes ~6 minutes once; subsequent daily syncs take ~1 second when unchanged.)*

---

## Step 2: Push Repo & Enable Daily GitHub Actions Sync (2 min)

1. Create a GitHub repository `psohal/AgentRCFECatalog`.
2. Push your local `main` branch:

```bash
cd /Users/luna/Dev/AgentRCFECatalog
git remote add origin https://github.com/psohal/AgentRCFECatalog.git
git push -u origin main
```

3. In GitHub → **Settings → Secrets and variables → Actions**, add:
   - Secret `DATABASE_URL`: your Neon connection string.
   - *(Optional)* Secret `ALERT_WEBHOOK_URL`: free Discord or Slack incoming webhook URL for schema-drift alerts.
4. Go to **Actions → Daily California RCFE Data Sync → Run workflow** to verify the automated cloud sync passes (and keep `daily-sync.yml` running every morning at `13:00 UTC`).

---

## Step 3: Create Free PostHog Project (2 min)

1. Sign up free at https://posthog.com (choose **US Cloud** to match `POSTHOG_HOST=https://us.i.posthog.com`).
2. Copy your Project API Key (`phc_...`) from **Project Settings**.
3. Events tracked automatically (with zero PII — daily-salted SHA-256 `anon_*` distinct IDs):
   - `mcp_initialize` (`client_name`, `client_version`, `ai_agent_family`)
   - `mcp_tool_called` (`tool_name`, `county`, `city`, `alw_only`, `zero_type_a`, `cdss_facility_number`, `duration_ms`)
   - `facility_viewed` (`channel`: `html` | `markdown` | `api`, `cdss_facility_number`, `county`, `license_status`, `accepts_alw_medi_cal`)
   - `directory_searched` (`channel`, search filters, `result_count`)

---

## Step 4: Deploy Unified Web + Remote MCP Server to Cloudflare Workers (3 min)

```bash
cd /Users/luna/Dev/AgentRCFECatalog/apps/web

# Log in to your free Cloudflare account (opens browser once)
npx wrangler login

# Set encrypted secrets (never committed to Git)
npx wrangler secret put DATABASE_URL
npx wrangler secret put POSTHOG_API_KEY

# Deploy to Cloudflare Workers ($0 free tier)
npx wrangler deploy
```

Wrangler will print your permanent live HTTPS URL, e.g.:
`https://california-rcfe-catalog.<your-subdomain>.workers.dev`

*(Optional: if you add a custom domain later in Cloudflare Dashboard → Workers → Triggers → Custom Domains, set `npx wrangler secret put PUBLIC_BASE_URL` to `https://yourdomain.com`.)*

---

## Step 5: Post-Deploy Smoke Test & Distribution (2 min)

Verify your live deployment (replace `<LIVE_URL>` with your Workers URL):

```bash
curl -sS https://<LIVE_URL>/health
curl -sS https://<LIVE_URL>/robots.txt
curl -sS https://<LIVE_URL>/llms.txt | head -n 20
curl -sS -X POST https://<LIVE_URL>/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_california_rcfe_stats","arguments":{"county":"Placer"}}}'
```

Then drive early traction:
1. Submit `https://<LIVE_URL>/sitemap.xml` in **Google Search Console** and **Bing Webmaster Tools** (powers ChatGPT Search).
2. Add `https://<LIVE_URL>/mcp` to **Claude.ai Connectors**, **Smithery / Glama / Awesome-MCP** public MCP registries.
3. Watch **PostHog** to see which AI platforms, counties, and specific RCFE facilities attract the highest query volume — use that traction data to prioritize Phase 3 outreach.

## Related Documents

- [California RCFE Web Directory & REST API](../data/web-and-api.md)
- [California RCFE MCP Server](../data/mcp-server.md)
- [Local Zero-Cost Runbook](./local-zero-cost-runbook.md)
