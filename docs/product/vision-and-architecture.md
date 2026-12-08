---
type: concept
title: Product Vision & Multi-Protocol Agent Architecture
description: Core thesis, target personas, and 5-layer agent accessibility architecture for the California Agent-Friendly RCFE Directory.
status: active
updated: 2026-12-07
tags:
  - product
  - vision
  - architecture
  - mcp
  - webmcp
provenance:
  source: Product architecture specification and Phase 1 implementation
  verified_by: project-owner
trust:
  level: authoritative
  stale_after: 2027-06-07
---

# Product Vision & Multi-Protocol Agent Architecture

## Core Thesis

When adult children search for senior care using AI assistants (ChatGPT, Claude, Perplexity, or browser-based agents), traditional display-ad and SEO click-funnel directories fail because agents synthesize answers directly inside the chat interface.

**AgentRCFECatalog** is engineered as a **structured data API, deterministic compliance engine, and compliant transaction layer for AI agents**. Rather than monetizing passive pageviews, the platform creates a defensible data moat around:

1. **Verified daily California state licensing & compliance data** (zero-hallucination deterministic metrics with exact CDSS source URLs).
2. **Proprietary operator-verified live inventory** (real-time bed openings, private vs. shared room base rates, and clinical care capabilities that state datasets never contain).
3. **Compliant agent-triggered tour introductions** enforcing California statutory protections in code.

## Primary Consumers

| Consumer | Need | Primary Interface |
| --- | --- | --- |
| AI Assistants & Care-Navigation Agents | Multi-constraint filtering (location radius, bed capacity, zero Type A citations, ALW eligibility, live openings) | Remote MCP Server, OpenAPI 3.1, `/llms.txt`, Markdown mirrors |
| Browser-Based Agents | Typed tool execution without fragile DOM scraping | WebMCP declarative tool contracts |
| RCFE Operators & Administrators | Claim profiles, publish live open beds/rates, receive qualified tours | Owner Claim & Inventory Portal (Phase 3) |
| Enterprise Healthcare / Elder-Law Buyers | Bulk compliance feeds, historical citation tracking, discharge planning | Metered REST API & change-event streams (Phase 4) |

## Five-Layer Agent Accessibility Stack

1. **Canonical Entity Pages** — Server-Side Rendered (SSR) HTML with nested Schema.org JSON-LD (`MedicalBusiness` / `LocalBusiness` + `FAQPage`) so crawlers extract verified data without client JS.
2. **Agent Readability Index** — `/llms.txt`, `/llms-full.txt`, and Markdown mirrors (`/facility/{id}.md`) cutting LLM token overhead by up to 80%.
3. **Remote MCP Server** — Model Context Protocol over Streamable HTTP / stdio exposing `search_rcfes`, `get_facility_profile`, `compare_rcfes`, and (Phase 4) `request_pricing_and_tour`.
4. **Browser Tool Contracts (WebMCP)** — Declarative typed tools embedded on search and profile pages (`check_availability`, `book_tour`).
5. **OpenAPI 3.1 Specification** — Machine-readable `/openapi.json` for custom GPTs, LangChain/LlamaIndex pipelines, and B2B integrators.

## Related Concepts

- [Phased Execution Roadmap](./roadmap.md)
- [Monetization Model](./monetization-model.md)
- [Canonical Facility Schema](../data/canonical-facility-schema.md)
- [Compliance Guardrails](../domain/compliance-guardrails.md)
