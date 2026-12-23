---
name: California RCFE Catalog
description: Independent California senior-care licensing and compliance directory following the CA.gov State Web Template v6 (Oceanside) light, flat civic system while intentionally omitting official CA.gov agency marks.
colors:
  ocean-blue: "#046B99"
  ocean-blue-hover: "#035376"
  ocean-blue-deep: "#023A53"
  poppy-gold: "#FDB81E"
  civic-slate: "#323A45"
  ocean-tint: "#EEF8FB"
  ocean-soft: "#F7FCFD"
  ocean-mid: "#87B8CE"
  ocean-muted: "#4993B5"
  surface-white: "#FFFFFF"
  surface-subtle: "#FAFAFA"
  surface-muted: "#EDEDEF"
  border-hairline: "#D4D4D7"
  border-strong: "#BCBBC1"
  ink-strong: "#1F2229"
  ink-primary: "#3B3A48"
  ink-secondary: "#4A4958"
  ink-muted: "#5E5D6B"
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
    fontFamily: "Public Sans, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Noto Sans, Arial, sans-serif"
    fontSize: "clamp(1.75rem, 2.6vw, 2.375rem)"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  section-title:
    fontFamily: "Public Sans, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Noto Sans, Arial, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.28
    letterSpacing: "-0.02em"
  card-title:
    fontFamily: "Public Sans, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Noto Sans, Arial, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Public Sans, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Noto Sans, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  data-mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.9rem"
    fontWeight: 600
    lineHeight: 1.35
    fontFeature: "tnum"
rounded:
  sm: "4px"
  md: "4px"
---

# Design System: California RCFE Catalog

## Overview

**Creative North Star: "Authentic CA.gov V6 Oceanside — Light, Flat, Independent Civic Utility"**

California RCFE Catalog follows the calm, flat, high-legibility visual grammar of the California State Web Template v6 (Oceanside) as implemented on `webstandards.ca.gov`, while strictly respecting the [CA.gov branding policy](https://webstandards.ca.gov/web-policies/design-and-ux/ca-gov-branding/):

- Official CA.gov marks (`CA.gov lockup`, `CA.gov logo`, `CA.gov icon`, and the Great Seal of California) exist specifically to signal official State of California agency websites and are **intentionally omitted**.
- Instead of invented pseudo-government emblems or SaaS dashboard chrome, the site uses a clean typographic wordmark anchored by a `4px` Ocean Blue rule, a light `#EEF8FB` independent-provenance utility bar, plain-text `#046B99` navigation with a `4px` Poppy Gold active underline, flat shadowless `#FFFFFF` surfaces with `1px solid #D4D4D7` hairlines, and a clean light `#FFFFFF` footer.

## Colors

- **Ocean Blue (`#046B99`, hover `#035376`, deep `#023A53`):** Primary headings (`h1`), primary buttons, links, active chart series, and inner-page stat-box top rules.
- **Poppy Gold (`#FDB81E`):** Reserved strictly for the active primary navigation underline (`4px`) and sticky compare-tray top accent. Never used as full-width dark-bar stripes, decorative dots, or button backgrounds.
- **Oceanside Light Tint (`#EEF8FB`, soft `#F7FCFD`, mid `#87B8CE`):** Utility header bar, full-bleed home search band, table headers, and Medi-Cal ALW semantic tint.
- **Official CA.gov Neutral Scale:** Pure `#FFFFFF` page ground and cards, `#FAFAFA` subtle telemetry/footer bands, `#D4D4D7` hairline borders, `#3B3A48` body ink (`--gray-900`), `#1F2229` strong headings, `#5E5D6B` muted captions.
- **Semantic Compliance States:** Clean green (`#116638` on `#E6F4EA`), caution amber (`#7A4B00` on `#FEF6E0`), safety crimson (`#9E1B1B` on `#FDECEC`).

## Typography & Layout

- **Primary Font:** `Public Sans` (`400 / 500 / 600 / 700`) with CA.gov's native `system-ui` fallback stack.
- **Monospace:** `JetBrains Mono` strictly for 9-digit CDSS license numbers, dates, coordinates, and Title 22 codes, paired with `font-variant-numeric: tabular-nums`.
- **Flat-First Surfaces:** `box-shadow: none` across all cards, panels, stat boxes, and forms (only the sticky bottom compare tray uses a light elevation shadow).
- **Aligned Telemetry Grid:** Facility card metrics use `repeat(5, max-content)` on desktop with `white-space: nowrap` column labels so all 5 values align on a single horizontal baseline.
- **Purposeful Icon Restraint:** Icons appear only where semantically functional (`warning-triangle` for Probation/Closed/Type A safety alerts and `external-link` for off-site `ccld.dss.ca.gov` links) — never on navigation links, KPI labels, or neutral badges.
