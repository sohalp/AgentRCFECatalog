---
version: 1
slug: "src-ui-homepage-tsx"
primary_target: "src/ui/HomePage.tsx"
related_targets: ["src/ui/Layout.tsx","src/ui/styles.ts","src/ui/FacilityPage.tsx","src/ui/ComparePage.tsx","src/ui/InsightsPage.tsx","src/ui/CitiesPage.tsx","src/ui/CountiesPage.tsx","src/ui/GuidesPage.tsx","src/ui/ClaimPage.tsx"]
---

# Surface Brief: California RCFE Catalog Web Directory

- **Scope:** Full-site design system overhaul across all routes in `apps/web` (`/`, `/facility/:id`, `/compare`, `/insights`, `/cities`, `/city/:slug`, `/counties`, `/county/:slug`, `/guides`, `/guides/:slug`, `/facility/:id/claim`).
- **Mode:** Operate (primary directory, search, dossier verification, comparison, and data atlas) + Read (regulatory guides).
- **Audience:** Families and adult children urgently researching California senior care homes, plus care navigators, elder-law professionals, RCFE operators, and AI agents.
- **Job:** Locate actively licensed RCFEs by city/ZIP/radius, verify Title 22 Type A/B citation safety records and Medi-Cal ALW eligibility without paywalls, compare up to 5 homes side-by-side, and link directly to official CDSS state records.
- **Constraints:** Preserve Hono SSR on Cloudflare Workers, single `/assets/styles.css` stylesheet, vanilla JS interactive tray/maps, semantic accessibility, `.md`/JSON-LD/WebMCP agent contracts, CA H&S Code § 1569.47 guardrails, and honest non-agency disclosure (use MIT-licensed `@cagov/ds-icons` and official CA.gov Oceanside design standards without misusing the Great Seal or falsely claiming official `.ca.gov` status).

## Direction contract

- **THESIS:** Replace the generic warm-cream serif template with the official California State Web Template v6.6 Oceanside civic design language, giving families immediate public-agency legibility, zero-bloat speed, and verifiable state compliance signals while refusing commercial senior-living broker tropes.
- **OWN-WORLD:** CA.gov Oceanside palette (`#046B99` Ocean Blue primary, `#FDB81E` California Poppy Gold highlight/active rule, `#323A45` Standout Slate utility bar, `#EEF8FB` Light Ocean hero surface, `#FAFAFA`/`#FFFFFF` working grounds, semantic green `#116638` and crimson `#9E1B1B`), set in Public Sans with tabular numerals and authentic MIT-licensed `@cagov/ds-icons` SVGs (`cal-bear`, `ca-state`, `shield-check`, `file-certificate`, `house`, `hand-heart`, `location`, `warning-triangle`, `institute`, `external-link`, `search`, `table`, `map`).
- **STORY:** Families arrive at a calm, unmistakably Californian public-data interface, immediately understand it is an independent directory synced daily from official CDSS & DHCS records, filter 13,380+ homes by location and safety criteria in seconds, inspect clear compliance telemetry and Probation/Type A warnings, compare homes side-by-side, and click directly into official `ccld.dss.ca.gov` records.
- **FIRST VIEWPORT:** Slate utility bar (`#323A45`) with gold California Bear icon and honest independent-provenance notice over a `3px` Poppy Gold bar; crisp white primary masthead with the California State silhouette emblem and gold-underlined navigation tabs; Light Ocean (`#EEF8FB`) hero and filter band holding the H1, 4 aligned statewide KPI cards with CA.gov icons, and the full PostGIS search/filter card with Ocean Blue CTA; followed immediately by high-contrast facility cards on `#FAFAFA` carrying full borders (never one-sided bars), location-pin distance pills, licensed/ALW badges, and a 5-column tabular telemetry footer.
- **FORM:** California State Style Guide (CA.gov Oceanside v6.6 + `@cagov/ds-icons`), `seed: none (pinned)` — user brief: `"I want another version which uses the state of California style guides. Also use state of California icons and logos when appropriate"`.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
