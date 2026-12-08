---
type: reference
title: California RCFE Web Directory, REST API & Agent Mirrors (@rcfe/web)
description: Routes, calm civic-healthcare SSR design system, Schema.org JSON-LD, Markdown mirrors, /llms.txt, OpenAPI 3.1 REST API, WebMCP contracts, and Phase 2B eval suite.
status: active
updated: 2026-12-07
tags:
  - web
  - ssr
  - openapi
  - json-ld
  - llms-txt
  - webmcp
  - evals
provenance:
  source: apps/web/src/app.tsx, apps/web/src/evals.ts, apps/web/src/ui/styles.ts
  verified_by: phase-2b-eval-suite-6-of-6
trust:
  level: authoritative
  stale_after: 2027-03-07
---

# California RCFE Web Directory, REST API & Agent Mirrors (`@rcfe/web`)

`apps/web` is a lightweight Hono JSX SSR server running locally at **\$0** (`npm run web:dev` or `npm run web:start` on `http://127.0.0.1:3000`) that exposes the entire California RCFE catalog across all non-MCP agent and human protocols from one single source of truth (`@rcfe/db` + `@rcfe/shared`).

## Route Surface

| Route | Content-Type | Audience & Purpose |
| --- | --- | --- |
| `GET /` | `text/html` | Zero-JS SSR search directory with city/ZIP radius (PostGIS centroid), county, capacity, zero Type A, Medi-Cal ALW, and status filters + `WebSite` JSON-LD + `search_rcfes` WebMCP contract. |
| `GET /facility/{id}` | `text/html` | Canonical facility compliance dossier with prominent `Probation`/`Closed`/`Pending` warning banners, deterministic Title 22 notes, inspection/complaint tables, `LocalBusiness`/`MedicalBusiness` + `FAQPage` JSON-LD, `get_facility_profile` WebMCP contract, and Phase 3 owner-claim preview. |
| `GET /facility/{id}.md` | `text/markdown` | Token-efficient Markdown mirror (**82.8% smaller** than HTML in live evals). |
| `GET /counties` & `GET /county/{slug}` | `text/html` | Browseable 58-county index (highlighting Sacramento & Placer launch metro). |
| `GET /llms.txt` & `GET /llms-full.txt` | `text/plain` | Agent readability index & California RCFE regulatory guide. |
| `GET /openapi.json` | `application/json` | Valid OpenAPI 3.1.0 specification. |
| `GET /api/v1/facilities` | `application/json` | Multi-constraint REST search (`400` on invalid filters). |
| `GET /api/v1/facilities/{id}` | `application/json` | Single facility detailed JSON dossier (`404` if missing). |
| `GET /api/v1/stats` | `application/json` | Statewide or `?county=...` catalog counts and last CDSS sync timestamp. |
| `POST /mcp` | `text/event-stream` / JSON | Unified stateless Streamable HTTP Remote MCP Server (works on both Cloudflare Workers and Node.js). |
| `GET /robots.txt` & `/sitemap.xml` | `text/plain` / `application/xml` | AI-crawler-friendly robots policy & 7 paginated facility XML sitemaps (`/sitemaps/facilities/{n}.xml`). |
| `GET /health` | `application/json` | Health check & analytics status. |

## Anti-Slop Design System (`apps/web/src/ui/styles.ts`)

- Warm paper canvas (`#FAF9F6`), crisp white record cards (`#FFFFFF`), charcoal ink (`#1C1917`), calm forest-green primary (`#0F5132`).
- Strictly semantic regulatory badges (`Licensed`, `Probation`/`Closed` alerts, `Medi-Cal ALW`).
- Zero purple/indigo gradients, zero glassmorphism, zero decorative emojis, zero fake testimonials, zero required client JS, full `tabular-nums` alignment, mobile-safe `overflow-wrap: anywhere` and responsive breakpoints (`<=900px`, `<=560px`).

## Automated Phase 2B Eval Suite (`npm run web:eval`)

Verifies 6 dimensions live against PostgreSQL/PostGIS:
1. **Cross-Protocol Factual Parity** (`REST` vs `SSR_HTML` vs `JSON_LD` vs `MARKDOWN`)
2. **Agent Token Efficiency** (measured `82.8%` byte reduction on `.md` mirrors)
3. **Structured Protocol Specs** (OpenAPI 3.1.0, Schema.org `LocalBusiness`+`FAQPage`, `/llms.txt`, WebMCP)
4. **California Compliance Guardrails** (ALW & Probation/Closed paid-lead blocks + `role="alert"` banners)
5. **Anti-Slop & Semantic Accessibility** (zero-JS SSR, single `<h1>`, landmarks, labels, `tabular-nums`, mobile overflow guards, zero slop tokens)
6. **Warm Query Latency** (`2ms` `.md`, `3ms` SSR dossier, `26ms` SSR search, `63ms` PostGIS radius API)

## Related Documents

- [California RCFE MCP Server](./mcp-server.md)
- [Canonical Facility Schema](./canonical-facility-schema.md)
- [Compliance Guardrails](../domain/compliance-guardrails.md)
