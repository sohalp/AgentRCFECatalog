---
type: concept
title: Agent-Native Monetization Model
description: Three revenue streams designed for an AI-agent ecosystem, constrained by California referral and federal Anti-Kickback laws.
status: draft
updated: 2026-12-07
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

## Related Documents

- [Compliance Guardrails](../domain/compliance-guardrails.md)
- [Phased Execution Roadmap](./roadmap.md)
- [Canonical Facility Schema](../data/canonical-facility-schema.md)
