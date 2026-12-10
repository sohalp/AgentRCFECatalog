---
type: reference
title: California RCFE Web Directory, REST API & Agent Mirrors (@rcfe/web)
description: Routes, calm civic-healthcare SSR design system, Schema.org JSON-LD, Markdown mirrors, /llms.txt, OpenAPI 3.1 REST API, WebMCP contracts, and Phase 2B eval suite.
status: active
updated: 2026-12-10
tags:
  - web
  - ssr
  - openapi
  - json-ld
  - llms-txt
  - webmcp
  - server-card
  - aeo
  - evals
provenance:
  source: apps/web/src/app.tsx, apps/web/src/evals.ts, apps/web/src/ui/styles.ts
  verified_by: phase-2b-eval-suite-9-of-9
trust:
  level: authoritative
  stale_after: 2027-06-10
---

# California RCFE Web Directory, REST API & Agent Mirrors (`@rcfe/web`)

`apps/web` is a lightweight Hono JSX SSR server running locally at **\$0** (`npm run web:dev` or `npm run web:start` on `http://127.0.0.1:3000`) that exposes the entire California RCFE catalog across all non-MCP agent and human protocols from one single source of truth (`@rcfe/db` + `@rcfe/shared`).

## Route Surface

| Route | Content-Type | Audience & Purpose |
| --- | --- | --- |
| `GET /` | `text/html` | Zero-JS SSR search directory with city/ZIP radius (PostGIS centroid), county, capacity, zero Type A, Medi-Cal ALW, and status filters + `WebSite` JSON-LD + `search_rcfes` WebMCP contract. |
| `GET /facility/{id}` | `text/html` or `text/markdown` | Canonical facility compliance dossier with prominent `Probation`/`Closed`/`Pending` warning banners, deterministic Title 22 notes, inspection/complaint tables, `LocalBusiness`/`MedicalBusiness` + `FAQPage` JSON-LD, `get_facility_profile` WebMCP contract, `Link` alternate header, and HTTP `Accept: text/markdown` content negotiation (`Vary: Accept`). |
| `GET /facility/{id}.md` | `text/markdown` | Token-efficient Markdown mirror (**82.7% smaller** than HTML in live evals). |
| `GET /cities` & `GET /city/{slug}` | `text/html` | Programmatic city landing pages for all **534** active California cities with live stats, `CollectionPage` + `FAQPage` JSON-LD, and quick-filter presets. |
| `GET /counties` & `GET /county/{slug}` | `text/html` | Browseable 58-county index (highlighting Sacramento & Placer launch metro). |
| `GET /guides` & `GET /guides/{slug}` (`.md`) | `text/html` or `text/markdown` | 3 live-data California regulatory guides (`type-a-vs-type-b-citations`, `medi-cal-assisted-living-waiver-alw`, `board-and-care-vs-assisted-living-california`) with `Article` + `FAQPage` JSON-LD, `.md` mirrors, and `Accept: text/markdown` negotiation. |
| `GET /.well-known/mcp/server-card.json` & `/.well-known/mcp.json` | `application/json` | SEP-2127 MCP Server Card auto-discovery metadata pointing to `POST /mcp`. |
| `GET /.well-known/api-catalog` | `application/linkset+json` | RFC 9727 API Catalog linking both `/api/v1/facilities` and `/mcp` with `service-desc`, `service-doc`, and `status`. |
| `GET /.well-known/mcp-registry-auth` & `/<INDEXNOW_KEY>.txt` | `text/plain` | Official MCP Registry Ed25519 HTTP domain proof and IndexNow instant-indexing verification key. |
| `GET /llms.txt` & `GET /llms-full.txt` | `text/plain` | Agent readability index & California RCFE regulatory guide. |
| `GET /openapi.json` | `application/json` | Valid OpenAPI 3.1.0 specification. |
| `GET /api/v1/facilities` | `application/json` | Multi-constraint REST search (`400` on invalid filters). |
| `GET /api/v1/facilities/{id}` | `application/json` | Single facility detailed JSON dossier (`404` if missing). |
| `GET /api/v1/stats` | `application/json` | Statewide or `?county=...` catalog counts and last CDSS sync timestamp. |
| `POST /mcp` | `text/event-stream` / JSON | Unified stateless Streamable HTTP Remote MCP Server (4 tools, 2 resources, 3 curated prompts, `canonical_url` citations). |
| `GET /robots.txt` & `/sitemap.xml` | `text/plain` / `application/xml` | `Content-Signal: search=yes, ai-input=yes, ai-train=yes`, 14 explicitly welcomed AI crawlers, and XML sitemap index. |
| `GET /health` | `application/json` | Health check (`version: "0.4.0"`), endpoint directory & analytics status. |

## Anti-Slop Design System (`apps/web/src/ui/styles.ts`)

- Warm paper canvas (`#FAF9F6`), crisp white record cards (`#FFFFFF`), charcoal ink (`#1C1917`), calm forest-green primary (`#0F5132`).
- Strictly semantic regulatory badges (`Licensed`, `Probation`/`Closed` alerts, `Medi-Cal ALW`).
- Zero purple/indigo gradients, zero glassmorphism, zero decorative emojis, zero fake testimonials, zero required client JS, full `tabular-nums` alignment, mobile-safe `overflow-wrap: anywhere` and responsive breakpoints (`<=900px`, `<=560px`).

## Automated Eval Suite (`npm run web:eval`)

Verifies **9 dimensions** live against PostgreSQL/PostGIS (both local Docker and remote Neon):
1. **Cross-Protocol Factual Parity** (`REST` vs `SSR_HTML` vs `JSON_LD` vs `MARKDOWN`)
2. **Agent Token Efficiency** (measured `82.7%` byte reduction on `.md` mirrors + live facility total in `/llms.txt`)
3. **Structured Protocol Specs** (OpenAPI 3.1.0, Schema.org `LocalBusiness`+`FAQPage`, `/llms.txt`, WebMCP)
4. **California Compliance Guardrails** (ALW & Probation/Closed paid-lead blocks + `role="alert"` banners)
5. **Anti-Slop & Semantic Accessibility** (zero-JS SSR, single `<h1>`, landmarks, labels, `tabular-nums`, mobile overflow guards, zero slop tokens)
6. **Warm Query Latency** (`<150ms` local PostGIS budget; `<1000ms` remote cloud Neon WAN budget)
7. **Production Readiness & Unified MCP** (`POST /mcp`, `/robots.txt`, `/sitemap.xml`, security & CDN cache headers)
8. **Agent Discovery & AEO** (SEP-2127 MCP Server Cards, `Accept: text/markdown` + `Vary`/`Link` headers, `534` CA cities in `/sitemaps/cities.xml`, `/city/rocklin` `CollectionPage`+`FAQPage` JSON-LD, 3 live-data regulatory guides + `.md`)
9. **2026 Agent Discovery Boost** (RFC 9727 `/.well-known/api-catalog`, RFC 8288 homepage `Link` headers, `Schema.org/Dataset` JSON-LD, `Content-Signal` + AI bots in `robots.txt`, city/county/home Markdown mirrors, Official MCP Registry auth proof, IndexNow key file, 3 MCP Prompts, `canonical_url` citations)

## Related Documents

- [California RCFE MCP Server](./mcp-server.md)
- [Canonical Facility Schema](./canonical-facility-schema.md)
- [Compliance Guardrails](../domain/compliance-guardrails.md)
- [Agent Distribution & Traffic Playbook](../operations/agent-distribution-kit.md)
