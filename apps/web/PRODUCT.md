# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are families and adult children urgently researching Residential Care Facilities for the Elderly (RCFEs) in California for a loved one — often under time pressure following a hospitalization, fall, or sudden change in care needs. Secondary audiences include hospital discharge planners, care navigators, elder-law professionals, RCFE operators claiming their facility records, and AI assistants / MCP clients consuming structured regulatory records.

## Product Purpose

Provide a free, open, zero-registration-gate directory, compliance dossier, side-by-side comparison workspace, and 58-county Data Atlas covering all 13,380+ licensed, pending, probation, and closed California RCFEs. Success means a family can quickly locate appropriate facilities near their loved one, verify active license status and Title 22 Type A / Type B citation histories without paywalls or sales calls, compare shortlisted homes clearly, and verify every record directly against official California state agency links.

## Positioning

Unlike commercial senior-living referral brokers that gate listings behind phone-capture forms and monetize commissions, California RCFE Catalog is an open public-utility compliance record synced daily from the California Department of Social Services (CDSS CCLD) and Department of Health Care Services (DHCS Medi-Cal ALW). Citation explanations are mapped deterministically from official California Title 22 and Health & Safety Code statutes (never LLM-generated), and statutory protections (CA H&S Code § 1569.47 and Federal Anti-Kickback zero-fee rules for Medi-Cal ALW and non-Licensed facilities) are enforced directly in code.

## Operating Context

Families typically compare facilities across multiple tabs, print or share shortlists with siblings, inspect official CDSS PDFs/portals, check Medi-Cal Assisted Living Waiver (ALW) eligibility, and evaluate small board-and-care homes (1–6 beds) alongside larger assisted living communities (7+ beds). The web app runs as a fast, zero-bloat Hono SSR Cloudflare Worker backed by PostgreSQL + PostGIS (Neon), with lightweight vanilla JS for the persistent comparison tray, interactive 58-county California SVG choropleth, and neighborhood pin maps, alongside agent-native Markdown mirrors (`.md`), OpenAPI 3.1, Schema.org JSON-LD, WebMCP contracts, and a Remote MCP endpoint (`/mcp`).

## Capabilities and Constraints

- Full-site routes: Home / Directory Search (`/`), Facility Compliance Dossier (`/facility/:id`), Side-by-Side Compare (`/compare`), California Senior Care Data Atlas (`/insights`), Cities index (`/cities`, `/city/:slug`), Counties index (`/counties`, `/county/:slug`), Regulatory Guides (`/guides`, `/guides/:slug`), and Operator Claim (`/claim`).
- Technical constraints: Server-side rendered Hono JSX on Cloudflare Workers; single CSS stylesheet (`/assets/styles.css`) + minimal vanilla JS; no heavy client-side SPA framework; fast load and full accessibility.
- Preserved agent & SEO surfaces: `.md` mirrors, Schema.org JSON-LD, WebMCP declarative contracts, `/llms.txt`, `/openapi.json`, and `/.well-known/mcp/server-card.json` must remain intact.
- Statutory guardrails: Non-Licensed facilities (`Pending`, `Probation`, `Closed`) must display clear status warnings; Medi-Cal ALW homes and non-Licensed homes remain strictly non-commercial (`can_route_paid_leads: false`); every facility links directly to its official CDSS source URL.

## Brand Commitments

- Keep the name **California RCFE Catalog** (`californiaresidentialcarefacility.com`).
- Preserve a strict zero-paywall, zero-registration, non-salesy public-utility posture (never feel like a lead-gen senior-living broker).

## Evidence on Hand

- Live daily-synced database of 13,380+ California RCFEs from CDSS CCLD & DHCS Medi-Cal ALW with 97.5% PostGIS geocoding.
- Real interactive 58-county California SVG map (`apps/web/src/ui/california-counties-map-data.ts`), peer compliance benchmarks, 2-lane chronological inspection/complaint timelines, and deterministic Title 22 tour questions.
- No marketing testimonials, paid reviews, or unverified pricing claims exist and none may be fabricated.

## Product Principles

1. **Verifiable truth over brokerage:** Every claim, status, and citation ties back to official CDSS / DHCS records with deterministic plain-English statutory context.
2. **Urgent clarity without panic:** Families making high-stakes care decisions need immediate scannability for safety signals (license status, Type A citations, bed size, ALW eligibility) without alarmist clutter.
3. **Zero gates, zero bloat:** Every search, filter, dossier, comparison, and map loads instantly without sign-up walls or heavy client bundles.
4. **Equal rigor for humans and agents:** Human-facing UI upgrades preserve semantic HTML, accessible landmarks, and all machine-readable contracts.

## Accessibility & Inclusion

Must remain fully keyboard-navigable, WCAG AA+ contrast compliant, legible for older adults and stressed family caregivers on both desktop and mobile, with `tabular-nums` for license numbers, bed counts, and citation figures, and `prefers-reduced-motion` respected.
