---
name: California RCFE Catalog
description: California civic senior-care licensing and compliance directory modeled on the California State Web Template v6.6 Oceanside system.
colors:
  ocean-blue: "#046B99"
  ocean-blue-hover: "#035275"
  ocean-blue-deep: "#023E58"
  poppy-gold: "#FDB81E"
  poppy-gold-soft: "#FFF7DF"
  civic-slate: "#323A45"
  civic-slate-deep: "#242A32"
  ocean-tint: "#EEF8FB"
  ocean-mid: "#87B8CE"
  ocean-muted: "#4993B5"
  canvas-white: "#FAFAFA"
  surface-white: "#FFFFFF"
  surface-subtle: "#F2F5F7"
  border-hairline: "#D4D9DE"
  border-strong: "#9EB5C0"
  ink-primary: "#1F2229"
  ink-secondary: "#424B54"
  ink-muted: "#5A6570"
  status-ok-bg: "#E6F4EA"
  status-ok-ink: "#116638"
  status-ok-border: "#A5D6B7"
  status-warn-bg: "#FEF6E0"
  status-warn-ink: "#7A4B00"
  status-warn-border: "#E8B949"
  status-danger-bg: "#FDECEC"
  status-danger-ink: "#9E1B1B"
  status-danger-border: "#E5A0A0"
typography:
  headline:
    fontFamily: "Public Sans, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  section-title:
    fontFamily: "Public Sans, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.28
    letterSpacing: "-0.02em"
  card-title:
    fontFamily: "Public Sans, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Public Sans, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Public Sans, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    lineHeight: 1.3
  data-mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.35
    fontFeature: "tnum"
rounded:
  sm: "4px"
  md: "6px"
spacing:
  xs: "0.35rem"
  sm: "0.75rem"
  md: "1.25rem"
  lg: "1.65rem"
  xl: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.ocean-blue}"
    textColor: "{colors.surface-white}"
    rounded: "{rounded.sm}"
    padding: "0.55rem 1.15rem"
    height: "42px"
  button-primary-hover:
    backgroundColor: "{colors.ocean-blue-hover}"
    textColor: "{colors.surface-white}"
  button-secondary:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.civic-slate}"
    rounded: "{rounded.sm}"
    padding: "0.5rem 0.95rem"
    height: "42px"
  button-secondary-hover:
    backgroundColor: "{colors.ocean-tint}"
    textColor: "{colors.ocean-blue-hover}"
  facility-card:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "1.05rem 1.25rem"
  badge-licensed:
    backgroundColor: "{colors.status-ok-bg}"
    textColor: "{colors.status-ok-ink}"
    rounded: "{rounded.sm}"
    padding: "0.22rem 0.6rem"
  badge-alw:
    backgroundColor: "{colors.ocean-tint}"
    textColor: "{colors.ocean-blue-hover}"
    rounded: "{rounded.sm}"
    padding: "0.22rem 0.6rem"
  badge-danger:
    backgroundColor: "{colors.status-danger-bg}"
    textColor: "{colors.status-danger-ink}"
    rounded: "{rounded.sm}"
    padding: "0.22rem 0.6rem"
  utility-header:
    backgroundColor: "{colors.civic-slate}"
    textColor: "{colors.surface-white}"
    padding: "0.45rem 1.5rem"
---

# Design System: California RCFE Catalog

## Overview

**Creative North Star: "The California Civic Registry"**

California RCFE Catalog speaks with the calm, verifiable authority of California's public-service web standards—modeled directly on the California State Web Template v6.6 Oceanside system and paired with MIT-licensed `@cagov/ds-icons` vector icons. Families researching senior care under time pressure need instant scannability, trustworthy provenance, and zero friction rather than commercial lead-generation funnels.

The system deliberately rejects warm-cream serif editorial tropes, soft decorative gradients, one-sided colored card bars, and commercial senior-living broker styling. Every surface separates verified public compliance data from interactive controls through disciplined Oceanside color roles, tabular numeric alignment, and full-border card framing.

**Key Characteristics:**
- Official CA.gov Oceanside v6.6 civic palette anchored by California Ocean Blue, Poppy Gold navigation/utility rules, and Standout Slate framing.
- Authentic MIT-licensed `@cagov/ds-icons` inline SVGs (`cal-bear`, `ca-state`, `shield-check`, `file-certificate`, `house`, `hand-heart`, `location`, `warning-triangle`, `institute`, `external-link`).
- Honest civic attribution: clearly discloses daily CDSS & DHCS data provenance without misusing the official Great Seal of California or impersonating a `.ca.gov` agency.
- Fixed `rem` operational typography in Public Sans with `tabular-nums` across every license number, bed count, distance pill, and citation column.

## Colors

A disciplined California civic palette built around one primary interactive blue, one structural gold highlight reserved strictly for civic framing and active navigation, and high-contrast regulatory status tokens.

### Primary
- **Ocean Blue** (`#046B99`): Primary actions, links, active chart series, stat card top rules, and masthead emblem fill.
- **Ocean Blue Hover** (`#035275`): Hover states for primary buttons, links, and preset chips; Medi-Cal ALW badge foreground.
- **Ocean Blue Deep** (`#023E58`): Active press states and deep hover anchors.

### Secondary
- **Poppy Gold** (`#FDB81E`): Structural 3–4px rules under the utility header, active primary navigation tab underline, compare tray top border, footer top rule, California Bear mark, and map distance pin icon. Never used as body text or large background washes.
- **Ocean Tint** (`#EEF8FB`): Full-bleed Home hero/search band, table headers, active navigation tab fill, county map readout card, and Medi-Cal ALW badge ground.
- **Ocean Mid** (`#87B8CE`): Structural borders on Oceanside tinted panels, search card, preset chips, and choropleth mid-steps.
- **Ocean Muted** (`#4993B5`): Secondary choropleth and chart data series.

### Neutral
- **Civic Slate** (`#323A45`): Utility header bar, site footer, sticky compare tray, distance pills, and primary heading ink.
- **Canvas White** (`#FAFAFA`): Default page canvas behind white cards.
- **Surface White** (`#FFFFFF`): Cards, search panel, tables, and primary masthead.
- **Surface Subtle** (`#F2F5F7`): Secondary neutral badge ground and card telemetry band tint (`#F6F8FA`).
- **Ink Primary / Secondary / Muted** (`#1F2229` / `#424B54` / `#5A6570`): Three-step WCAG AA+ text hierarchy.

### Semantic Compliance States
- **Licensed / Clean Safety** (`#E6F4EA` background, `#116638` ink, `#A5D6B7` border): Actively licensed status badges, zero Type A citation readouts, and clean peer-benchmark markers.
- **Caution / Pending** (`#FEF6E0` background, `#7A4B00` ink, `#E8B949` border): Pending licenses, Type B / mid-tier citation callouts, and validation warnings.
- **Probation / Immediate Safety Risk** (`#FDECEC` background, `#9E1B1B` ink, `#E5A0A0` border): Probation/Closed status badges, non-Licensed alert banners, Type A citation alerts, and full-bordered high-attention facility cards.

### Named Rules
**The Poppy Gold Discipline Rule.** California Poppy Gold (`#FDB81E`) marks civic framing and active location only (utility rule, active tab underline, compare tray bar, footer edge, bear emblem, focus halo). Never place white text on Poppy Gold or use it for generic buttons.

**The Full-Border Framing Rule.** Every card, panel, KPI box, and alert banner uses a complete uniform perimeter border paired with leading `@cagov/ds-icons` badges—never a one-sided thick accent stripe on a rounded box and never nested bordered cards inside panels.

## Typography

**Primary & Display Font:** `Public Sans` (USWDS / CA.gov standard), falling back to `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`. One crisp humanist-grotesque family carries headings, navigation, controls, and prose so dense compliance pages scan effortlessly without display-font noise.

**Data & Code Font:** `JetBrains Mono` (fallback `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`) reserved strictly for CDSS license numbers, coordinates, sync timestamps, and Title 22 section codes.

### Hierarchy
- **Page Headline (`h1`)** (800 weight, `1.75rem`, `1.2` line-height, `-0.02em` tracking, `text-wrap: balance`): Primary directory, dossier, atlas, and guide headings.
- **Section Title (`h2`)** (700 weight, `1.25rem`, `1.28` line-height, `-0.02em` tracking): Chart headers, dossier tables, and result counts.
- **Card Title (`.facility-name`)** (800 weight, `1.125rem`, `1.25` line-height): Facility names in Ocean Blue for immediate scanability.
- **Body & Prose** (400 weight, `1rem`, `1.55` line-height, `65–72ch` max measure on leads and regulatory guides): Long-form explanations and plain-English citation summaries.
- **Labels & Form Headings** (700 weight, `0.8125rem`, sentence/title case — no all-caps eyebrows): Form labels, stat labels, and table column headers.
- **Tabular Numerals (`.tabular`)**: Enforced across all KPI strips, license numbers, distances, citation counts, and comparison tables.

## Layout

Centered maximum content width of `1220px` with `1.5rem` horizontal desktop gutters (`1rem` at `<= 600px`). The homepage opens with a full-bleed Light Ocean hero and search band (`hero-band`) containing an asymmetric top header (`1fr : 1.38fr` title/lead beside a 4-column KPI strip) directly above the white 4-column search filter card. Inner pages render inside `.site-main > .container` with a `2fr : 1fr` two-column dossier grid (`.dossier-grid`) and `1.15fr : 0.85fr` choropleth map layout (`.viz-map-layout`).

Responsive breakpoints collapse cleanly: `1024px` stacks `.hero-top`; `900px` moves search/stats to 2 columns and dossiers/maps/footer to 1 column; `720px` wraps card badges cleanly below titles; `600px` compacts the utility header, masthead, and keeps the mobile search form in a 2-column grid so the hero and primary Search button remain inside the `390×844` first viewport.

## Elevation & Depth

Flat-first civic architecture with subtle, low-contrast offset shadows reserved strictly for interactive separation and sticky overlays—never floating glow halos or decorative glassmorphism.

**Shadow Vocabulary:**
- **Card Rest (`--shadow-sm`):** `0 1px 3px rgba(31, 34, 41, 0.06)` — subtle lift on white panels and facility cards over `#FAFAFA`.
- **Interactive / Search Lift (`--shadow-card`):** `0 2px 8px rgba(4, 107, 153, 0.07)` — used on the primary search card and facility card hover state.
- **Sticky Compare Tray:** `0 -4px 16px rgba(31, 34, 41, 0.16)` — anchors the floating slate comparison tray above scrolled results.
- **Keyboard Focus Ring:** `outline: 2.5px solid #046B99; box-shadow: 0 0 0 4px rgba(253, 184, 30, 0.45)` — high-visibility double-contrast focus indicator across light and dark bands.

## Shapes

Restrained municipal geometry: `4px` radius (`--radius-sm`) for buttons, form inputs, badges, KPI cards, and preset chips; `6px` radius (`--radius-md`) for panels, facility cards, alert banners, and the masthead California emblem. Borders stay crisp (`1px` structural hairlines, `1.5px` on inputs, buttons, and high-attention Probation/Closed cards). No pill-shaped buttons or oversized rounded blobs.

## Components

- **Utility Provenance Header (`.utility-header`):** Civic Slate (`#323A45`) band over a `3px` Poppy Gold bottom rule carrying the gold `cal-bear` icon, independent public-data disclosure, and live CDSS sync date.
- **Primary Masthead & Tab Navigation (`.site-header`, `.site-nav`):** Crisp white bar with the `44×44px` Light Ocean `ca-state` emblem (with Poppy Gold accent dot) and horizontal navigation tabs carrying a `4px` Poppy Gold bottom underline and Light Ocean fill on `aria-current="page"`.
- **Primary & Secondary Buttons (`.btn-primary`, `.btn-secondary`):** `42px` minimum touch height (`38px` mobile), `4px` radius, `1.5px` border, crisp `150ms` transitions across hover, active, and dual-ring focus states.
- **Facility Compliance Card (`.facility-card`):** Zero-padding outer shell split into a white identity body (name, address, plain-English compliance summary, top-right status/distance/ALW badges) and a `#F6F8FA` 5-column tabular telemetry footer with direct `ccld.dss.ca.gov` external link and `+ Compare` toggle. Probation/Closed cards upgrade to a full `1.5px` crimson border and `#FFF9F9` body tint.
- **Sticky Compare Tray (`.compare-tray`):** Civic Slate bottom bar topped by a `3px` Poppy Gold border holding selected facility chips and direct comparison actions.
- **58-County Data Atlas & Compliance Visuals:** Inline accessible SVGs harmonized to the Oceanside Blue ramp (`#EEF3F6` → `#046B99`), clean green (`#116638`), caution amber (`#D97706`), and crimson (`#9E1B1B`).

## Do's and Don'ts

### Do:
- **Do** use official MIT-licensed `@cagov/ds-icons` via `<CaIcon />` for every UI and regulatory icon so stroke weight and proportions remain uniform.
- **Do** preserve the honest utility-bar and footer non-agency disclosure wherever California civic marks appear.
- **Do** apply `.tabular` (`font-variant-numeric: tabular-nums`) to every license number, bed capacity, distance pill, and citation table.
- **Do** keep every CSS gradient out of `/assets/styles.css` (enforced by automated anti-slop tests) and respect `prefers-reduced-motion`.

### Don't:
- **Don't** use the official Great Seal of California or claim to be an official `.ca.gov` state government website.
- **Don't** add one-sided thick accent stripes on rounded cards or alert banners—use full borders, tinted surfaces, and leading icons instead.
- **Don't** introduce decorative emojis, purple/indigo AI gradients, or tracked-out all-caps eyebrow kickers above headings.
- **Don't** break zero-bloat SSR parity (`.md` mirrors, Schema.org JSON-LD, WebMCP contracts, or CA H&S Code § 1569.47 statutory guardrails).
