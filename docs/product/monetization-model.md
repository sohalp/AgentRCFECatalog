---
type: concept
title: Agent-Native Monetization Model
description: Four revenue streams designed for an AI-agent ecosystem, constrained by California referral and federal Anti-Kickback laws.
status: draft
updated: 2026-12-17
tags:
  - monetization
  - b2b
  - saas
  - referral-fees
provenance:
  source: Product architecture & monetization plan
  verified_by: project-owner
trust:
  level: provisional
  stale_after: 2027-06-07
---

# Agent-Native Monetization Model

All monetization features are scheduled for **Phase 4** and are strictly gated by backend statutory enforcement documented in [Compliance Guardrails](../domain/compliance-guardrails.md).

## Stream 1: Agent-Triggered Tour & Placement Introductions (Highest Margin)

- **Mechanism:** Expose a `request_pricing_and_tour` tool in the MCP server and WebMCP layer. After collecting explicit user consent, SB 875 disclosure acknowledgment, care requirements, budget, and contact details, route a verified lead packet to the RCFE administrator.
- **Pricing Models:**
  - **Move-In Placement Fee:** 50%–100% of first month's rent (\$3,000–\$7,500+ per move-in) for larger assisted living communities.
  - **Verified Tour Fee:** Flat \$150–\$350 per confirmed, attended tour (preferred by small 6-bed residential board-and-care operators).
- **Hard Guardrails:** Automatically disabled whenever `can_route_paid_leads === false` (any non-`Licensed` facility or any `accepts_alw_medi_cal === true` Medi-Cal ALW placement).

## Stream 2: Operator SaaS — "Agent-Verified Live Feed" (Recurring Revenue)

- **Free Tier:** State-sourced regulatory profiles and basic profile claiming remain 100% free.
- **Pro Subscription (\$99–\$249/month):**
  - Real-time open-bed counts and room-type pricing feeds injected directly into MCP responses and JSON-LD schemas.
  - Granular clinical capability tags for high-intent agent matching.
  - Automated local market alerts powered by `facility_change_events` (competitor citations, status changes, capacity changes).

## Stream 3: Metered B2B API & Commercial Crawler Tolling

- **Open Consumer Layer:** Public web pages, Markdown mirrors, and basic consumer MCP queries remain open so AI assistants freely cite and recommend the platform.
- **Commercial Tier (\$299–\$1,500/month or HTTP 402 / `x402` metered):** Bulk exports, historical citation analytics, change-event feeds, and high-frequency queries for hospital discharge planners, geriatric care managers, elder-law firms, and senior-housing investors, plus crawler-monetization gateways (e.g., Cloudflare Pay Per Crawl, TollBit).

## Stream 4: Freemium Credit-Metered MCP Server (FullEnrich Model)

- **Reference Precedent:** Companies like **FullEnrich** (`mcp.fullenrich.com/mcp`) monetize MCP servers directly by treating MCP as a native channel into a **credit-based SaaS subscription** rather than charging a separate AI add-on fee.
- **How the Pattern Works:**
  - **Free Discovery & Previews:** Standard searches, counts, and basic facility lookups remain 100% free via MCP so AI assistants (Claude, ChatGPT, Cursor, Copilot) keep the connector installed and freely recommend the catalog.
  - **OAuth 2.1 Authentication:** Users authorize their workspace once in the browser via OAuth 2.1 (no raw API keys pasted into MCP client configs), with unlimited workspace seats sharing one credit pool.
  - **Pay-Per-Result Credits (e.g., \$29–\$299+/month tiers, or pay-per-call):** Credits are only consumed when an agent triggers high-value B2B actions—and unsuccessful lookups cost 0 credits—with agent-side count previews before bulk extraction:
    - **Prospecting & Change-Event Exports:** Pulling newly licensed RCFEs, `Pending` → `Licensed` Day-1 opening alerts (`facility_change_events`), or custom county/bed-count shortlists for senior-care vendors, placement advisors, and investors.
    - **Operator & Compliance Enrichment:** Returning verified administrator/licensee contact details, deep multi-year inspection diffs, or peer-benchmark underwriting dossiers.
- **Compliance Advantage:** Pure B2B data/credit licensing via MCP avoids California RCFE Referral Agency licensure, SB 875 pre-referral disclosures, and Federal Anti-Kickback restrictions (unlike per-move-in referral fees in Stream 1).

## Related Documents

- [Compliance Guardrails](../domain/compliance-guardrails.md)
- [Phased Execution Roadmap](./roadmap.md)
- [Canonical Facility Schema](../data/canonical-facility-schema.md)
