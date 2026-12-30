export const DESIGN_SYSTEM_CSS = `/* California RCFE Catalog — CA.gov State Web Template v6 (Oceanside) Civic Design System */
:root {
  /* CA.gov State Web Template v6 Oceanside Tokens */
  --ca-blue: #046B99;
  --ca-blue-dark: #035D85;
  --ca-blue-hover: #035376;
  --ca-blue-deep: #023A53;
  --ca-gold: #FDB81E;
  --ca-slate: #323A45;
  --ca-slate-deep: #242A32;
  --ca-ocean-tint: #EEF8FB;
  --ca-ocean-soft: #F7FCFD;
  --ca-ocean-mid: #87B8CE;
  --ca-ocean-muted: #4993B5;

  /* Official CA.gov Neutral Scale */
  --bg-paper: #FFFFFF;
  --bg-surface: #FFFFFF;
  --bg-subtle: #FAFAFA;
  --bg-muted: #EDEDEF;
  --border-hairline: #D4D4D7;
  --border-strong: #BCBBC1;
  --ink-primary: #3B3A48;
  --ink-strong: #1F2229;
  --ink-secondary: #4A4958;
  --ink-muted: #5E5D6B;

  /* Semantic Aliases */
  --brand-primary: var(--ca-blue);
  --brand-hover: var(--ca-blue-hover);
  --brand-tint: var(--ca-ocean-tint);
  --brand-border: var(--ca-ocean-mid);

  /* Compliance & Regulatory Semantics */
  --ok-bg: #E6F4EA;
  --ok-ink: #116638;
  --ok-border: #A5D6B7;
  --alw-bg: #EEF8FB;
  --alw-ink: #035376;
  --alw-border: #87B8CE;
  --warn-bg: #FEF6E0;
  --warn-ink: #7A4B00;
  --warn-border: #E8B949;
  --danger-bg: #FDECEC;
  --danger-ink: #9E1B1B;
  --danger-border: #E5A0A0;

  /* Typography — Public Sans (CA.gov V6 Standard) + JetBrains Mono */
  --font-sans: "Public Sans", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", Arial, sans-serif;
  --font-serif: var(--font-sans);
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  /* Radii & Layout */
  --radius-sm: 4px;
  --radius-md: 4px;
  --max-width: 1200px;
}

*, *::before, *::after {
  box-sizing: border-box;
}

html {
  font-size: 16px;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

body {
  margin: 0;
  background: var(--bg-paper);
  color: var(--ink-primary);
  font-family: var(--font-sans);
  font-size: 1rem;
  line-height: 1.55;
  caret-color: var(--ca-blue);
}

::selection {
  background: #CBE9F4;
  color: var(--ca-slate-deep);
}

a {
  color: var(--ca-blue);
  text-decoration-thickness: 1.5px;
  text-underline-offset: 3px;
}

a:hover {
  color: var(--ca-blue-hover);
}

:focus-visible {
  outline: 2px solid #2EA3F2;
  outline-offset: 2px;
}

.skip-link {
  position: absolute;
  left: -9999px;
  top: 0;
  background: var(--ca-blue);
  color: #FFFFFF;
  padding: 0.65rem 1rem;
  font-weight: 700;
  z-index: 200;
}

.skip-link:focus {
  left: 0.75rem;
  top: 0.75rem;
  border-radius: var(--radius-sm);
}

.container {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0 1.5rem;
}

.tabular {
  font-variant-numeric: tabular-nums;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

/* Purposeful Inline SVG Icons (@cagov/ds-icons — alerts & external links) */
.ca-ico {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: -0.16em;
}

.ca-ico-xs {
  width: 0.875rem;
  height: 0.875rem;
}

.ca-ico-sm {
  width: 1rem;
  height: 1rem;
}

.ca-ico-md {
  width: 1.25rem;
  height: 1.25rem;
}

.ca-ico-lg {
  width: 1.75rem;
  height: 1.75rem;
}

/* CA.gov V6 Light Oceanside Utility Header */
.utility-header {
  background: var(--ca-ocean-tint);
  color: var(--ink-primary);
  border-bottom: 1px solid var(--border-hairline);
  font-size: 0.8125rem;
  line-height: 1.4;
}

.utility-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem 1.25rem;
  min-height: 40px;
  padding-top: 0.45rem;
  padding-bottom: 0.45rem;
}

.utility-brand {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  color: var(--ink-secondary);
}

.utility-brand strong {
  color: var(--ink-strong);
  font-weight: 700;
}

.utility-sep {
  color: var(--ink-muted);
}

.utility-meta {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  font-size: 0.8125rem;
  color: var(--ink-secondary);
}

.utility-meta a {
  color: var(--ink-strong);
  font-weight: 600;
  text-decoration: underline;
}

.utility-meta a:hover {
  color: var(--ca-blue);
}

.utility-sync {
  color: var(--ink-secondary);
  font-weight: 500;
}

/* CA.gov V6 White Masthead & Clean Text Navigation */
.site-header {
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-hairline);
}

.header-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  justify-content: space-between;
  gap: 0.5rem 2rem;
  min-height: 78px;
}

.brand {
  text-decoration: none;
  color: var(--ink-strong);
  display: inline-flex;
  align-items: center;
  gap: 0.85rem;
  padding: 0.85rem 0;
}

.brand:hover {
  color: var(--ca-blue);
}

.brand-rule {
  width: 4px;
  height: 38px;
  background: var(--ca-blue);
  border-radius: 1px;
  flex-shrink: 0;
}

.brand-text {
  display: flex;
  flex-direction: column;
}

.brand-title {
  font-size: 1.3125rem;
  font-weight: 700;
  color: var(--ink-strong);
  letter-spacing: -0.02em;
  line-height: 1.15;
}

.brand:hover .brand-title {
  color: var(--ca-blue);
}

.brand-sub {
  font-size: 0.8125rem;
  color: var(--ink-muted);
  margin-top: 0.15rem;
}

.site-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0.25rem;
}

.site-nav a {
  display: inline-flex;
  align-items: center;
  padding: 0.75rem 0.9rem;
  color: var(--ca-blue);
  text-decoration: none;
  font-size: 1rem;
  font-weight: 600;
  border-bottom: 4px solid transparent;
  transition: color 0.15s ease, border-color 0.15s ease;
}

.site-nav a:hover {
  color: var(--ca-blue-hover);
  border-bottom-color: var(--ca-ocean-mid);
}

.site-nav a.is-active {
  color: var(--ca-blue-deep);
  border-bottom-color: var(--ca-gold);
}

/* Main Content Regions */
.site-main {
  padding: 2rem 0 4rem;
}

.site-main-flush {
  padding: 0 0 4rem;
}

.home-body {
  padding-top: 2rem;
}

/* Typography Scale (CA.gov V6 Oceanside) */
h1, h2, h3 {
  font-family: var(--font-sans);
  letter-spacing: -0.02em;
  margin-top: 0;
  text-wrap: balance;
}

h1 {
  font-size: clamp(1.75rem, 2.6vw, 2.375rem);
  font-weight: 700;
  line-height: 1.2;
  color: var(--ca-blue);
  margin-bottom: 0.6rem;
}

h2 {
  font-size: 1.375rem;
  font-weight: 700;
  line-height: 1.28;
  color: var(--ink-strong);
  margin-bottom: 0.7rem;
}

h3 {
  font-size: 1.0625rem;
  font-weight: 700;
  line-height: 1.35;
  color: var(--ink-strong);
  margin-bottom: 0.4rem;
}

.lead {
  color: var(--ink-secondary);
  font-size: 1.0625rem;
  line-height: 1.55;
  max-width: 72ch;
  margin: 0 0 1.25rem;
}

/* Full-Bleed Oceanside Page & Search Band (Home) */
.hero-band {
  background: var(--ca-ocean-tint);
  border-bottom: 1px solid var(--border-hairline);
  padding: 2rem 0 1.85rem;
}

.nowrap {
  white-space: nowrap;
}

.hero-header {
  margin-bottom: 1.35rem;
}

.hero-header h1 {
  max-width: 28ch;
  margin-bottom: 0.5rem;
}

.hero-header .lead {
  max-width: 72ch;
  margin-bottom: 0.9rem;
}

/* Flat Inline Statewide Summary Strip (No SaaS Stat Cards) */
.hero-summary-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 1.5rem;
  padding-top: 0.75rem;
  border-top: 1px solid #C5DCE6;
  font-size: 0.875rem;
  color: var(--ink-secondary);
}

.hero-summary-item {
  display: inline-flex;
  align-items: baseline;
  gap: 0.35rem;
  white-space: nowrap;
}

.hero-summary-item strong {
  font-size: 1rem;
  font-weight: 700;
  color: var(--ink-strong);
}

/* Flat Stats Strip (Used on Data Atlas, City, County Pages) */
.stats-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
  margin-bottom: 1.75rem;
}

.stat-box {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-top: 3px solid var(--ca-blue);
  border-radius: var(--radius-sm);
  padding: 0.9rem 1rem;
}

.dossier-kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-top: 1.35rem;
  padding-top: 1.1rem;
  border-top: 1px solid var(--border-hairline);
  gap: 0.85rem 0;
}

.dossier-kpi-cell {
  padding: 0.1rem 1rem 0.1rem 0;
}

.dossier-kpi-cell + .dossier-kpi-cell {
  padding-left: 1rem;
  border-left: 1px solid var(--border-hairline);
}

.home-atlas-section {
  margin-top: 2.5rem;
}

.stat-label {
  display: block;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--ink-muted);
  line-height: 1.3;
}

.stat-value {
  display: block;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--ink-strong);
  line-height: 1.25;
  margin-top: 0.2rem;
}

.stat-value a {
  text-decoration: none;
}

.stat-value a:hover {
  text-decoration: underline;
}

.stats-strip-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-bottom: 0;
}

.stat-note {
  font-size: 0.8125rem;
  color: var(--ink-muted);
  display: block;
  margin-top: 0.2rem;
}

/* Flat Panels & Search Form */
.panel {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 1.4rem 1.5rem;
  margin-bottom: 1.5rem;
}

.search-card {
  background: var(--bg-surface);
  border: 1px solid var(--ca-ocean-mid);
  border-radius: var(--radius-md);
  padding: 1.25rem 1.4rem;
}

.search-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.9rem 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field label {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--ink-strong);
}

.field input[type="text"],
.field input[type="search"],
.field input[type="number"],
.field input[type="email"],
.field input[type="tel"],
.field select {
  width: 100%;
  min-height: 42px;
  padding: 0.45rem 0.7rem;
  border: 1px solid #72717C;
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--ink-strong);
  font-family: inherit;
  font-size: 0.9375rem;
  transition: border-color 0.15s ease;
}

.field input:hover,
.field select:hover {
  border-color: var(--ca-blue);
}

.field input::placeholder,
.claim-form textarea::placeholder {
  color: #6B6A78;
}

.filter-bar-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.85rem 1.25rem;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--bg-muted);
}

.checkbox-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem 1.5rem;
  align-items: center;
}

.checkbox-label {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--ink-primary);
  cursor: pointer;
}

.checkbox-label input {
  width: 18px;
  height: 18px;
  accent-color: var(--ca-blue);
}

.actions-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
}

.btn-primary {
  background: var(--ca-blue);
  color: #FFFFFF;
  border: 1px solid var(--ca-blue);
  border-radius: var(--radius-sm);
  padding: 0.55rem 1.25rem;
  min-height: 44px;
  font-family: inherit;
  font-size: 0.9375rem;
  font-weight: 700;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.btn-primary:hover {
  background: var(--ca-blue-hover);
  border-color: var(--ca-blue-hover);
  color: #FFFFFF;
}

.btn-primary:active {
  background: var(--ca-blue-deep);
}

.btn-secondary {
  background: var(--bg-surface);
  color: var(--ca-blue);
  border: 1px solid var(--ca-blue);
  border-radius: var(--radius-sm);
  padding: 0.5rem 1rem;
  min-height: 44px;
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.btn-secondary:hover {
  background: var(--ca-ocean-tint);
  border-color: var(--ca-blue-hover);
  color: var(--ca-blue-hover);
}

.search-meta-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem 1.25rem;
  margin-top: 0.9rem;
  padding-top: 0.85rem;
  border-top: 1px solid var(--bg-muted);
}

.presets {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 0.75rem;
  margin-top: 0.85rem;
  font-size: 0.875rem;
  color: var(--ink-muted);
}

.search-meta-bar .presets {
  margin-top: 0;
}

.preset-link {
  color: var(--ca-blue);
  text-decoration: underline;
  font-weight: 600;
}

.preset-link:hover {
  color: var(--ca-blue-hover);
}

.preset-sep {
  color: var(--border-strong);
  user-select: none;
}

.source-provenance-note {
  font-size: 0.8125rem;
  color: var(--ink-muted);
}

/* Regulatory Status Tags (Minimal, High-Contrast) */
.badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  align-items: center;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.18rem 0.55rem;
  border-radius: var(--radius-sm);
  font-size: 0.78125rem;
  font-weight: 600;
  border: 1px solid transparent;
  line-height: 1.35;
  white-space: nowrap;
}

.badge-licensed {
  background: var(--ok-bg);
  color: var(--ok-ink);
  border-color: var(--ok-border);
}

.badge-warn {
  background: var(--warn-bg);
  color: var(--warn-ink);
  border-color: var(--warn-border);
}

.badge-danger {
  background: var(--danger-bg);
  color: var(--danger-ink);
  border-color: var(--danger-border);
}

.badge-alw {
  background: var(--alw-bg);
  color: var(--alw-ink);
  border-color: var(--alw-border);
}

.badge-neutral {
  background: var(--bg-subtle);
  color: var(--ink-secondary);
  border-color: var(--border-hairline);
}

.distance-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  background: var(--ca-slate);
  color: #FFFFFF;
  padding: 0.18rem 0.55rem;
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: 0.78125rem;
  font-weight: 600;
  line-height: 1.35;
  white-space: nowrap;
}

/* Alert Banners (Full Perimeter Border + Leading Warning Icon) */
.alert-banner {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  border-radius: var(--radius-md);
  padding: 0.95rem 1.2rem;
  margin-bottom: 1.5rem;
  border: 1.5px solid var(--danger-border);
  background: var(--danger-bg);
  color: var(--danger-ink);
  font-size: 0.9375rem;
  font-weight: 600;
}

.alert-banner-warn {
  border-color: var(--warn-border);
  background: var(--warn-bg);
  color: var(--warn-ink);
}

.alert-banner-ok {
  background: var(--ok-bg);
  border-color: var(--ok-border);
  color: var(--ok-ink);
}

/* Results List & Facility Registry Rows */
.results-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1.1rem;
}

.results-header h2 {
  margin-bottom: 0;
}

.results-meta {
  font-size: 0.9rem;
  color: var(--ink-muted);
}

.facility-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.facility-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  overflow: hidden;
  transition: border-color 0.15s ease;
}

.facility-card:hover {
  border-color: var(--ca-blue);
}

.facility-card-alert {
  border: 1.5px solid var(--danger-border);
}

.facility-card-alert:hover {
  border-color: #B91C1C;
}

.facility-card-body {
  padding: 1.15rem 1.35rem 1rem;
}

.facility-card-alert .facility-card-body {
  background: #FFF9F9;
}

.facility-card-top {
  display: flex;
  flex-wrap: nowrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem 1.25rem;
}

.facility-card-main {
  min-width: 0;
  flex: 1 1 auto;
}

.facility-card-top > .badges,
.facility-card-top > .actions-row {
  flex-shrink: 0;
  justify-content: flex-end;
}

.facility-name {
  font-size: 1.1875rem;
  font-weight: 700;
  margin: 0 0 0.25rem;
  line-height: 1.25;
}

.facility-name a {
  color: var(--ca-blue);
  text-decoration: none;
}

.facility-name a:hover {
  color: var(--ca-blue-hover);
  text-decoration: underline;
}

.facility-address {
  font-size: 0.9rem;
  color: var(--ink-secondary);
  margin: 0;
}

.facility-summary-line {
  margin: 0.5rem 0 0;
  font-size: 0.9rem;
  color: var(--ink-primary);
  font-weight: 400;
  display: flex;
  align-items: flex-start;
  gap: 0.4rem;
}

.facility-summary-line .ca-ico {
  margin-top: 0.24rem;
}

.facility-summary-line-alert {
  color: var(--danger-ink);
  font-weight: 600;
}

/* Aligned Telemetry Footer Band (Single-Line Labels, Even Baselines) */
.card-telemetry-band {
  background: var(--bg-subtle);
  border-top: 1px solid var(--bg-muted);
  padding: 0.8rem 1.35rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
}

.card-metrics {
  display: grid;
  grid-template-columns: repeat(5, max-content);
  gap: 0.5rem 1.65rem;
  flex: 0 1 auto;
}

.metric-item {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.metric-k {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--ink-muted);
  white-space: nowrap;
  line-height: 1.3;
}

.metric-v {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--ink-strong);
  white-space: nowrap;
  line-height: 1.35;
}

.metric-v-good {
  color: var(--ok-ink);
}

.metric-v-alert {
  color: var(--danger-ink);
}

.card-footer-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.95rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--ink-muted);
}

.card-footer-links a {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  text-decoration: none;
}

.card-footer-links a:hover {
  text-decoration: underline;
}

.card-footer-cdss {
  color: var(--ink-primary);
}

.card-footer-cdss:hover {
  color: var(--ca-blue);
}

.guide-card-inner {
  padding: 1.25rem 1.35rem;
}

.guide-card-inner .card-footer-links {
  margin-top: 0.85rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--bg-muted);
}

/* Breadcrumbs & Dossier Two-Column Layout */
.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.875rem;
  color: var(--ink-muted);
  margin-bottom: 1rem;
}

.breadcrumb a {
  font-weight: 600;
  text-decoration: underline;
}

.dossier-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(290px, 1fr);
  gap: 1.5rem;
  align-items: start;
}

.dossier-grid > * {
  min-width: 0;
}

.kv-list {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 0.6rem 1.25rem;
  margin: 0;
  font-size: 0.9375rem;
}

.kv-list dt {
  color: var(--ink-muted);
  font-weight: 600;
}

.kv-list dd {
  margin: 0;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--ink-strong);
  font-weight: 600;
}

.citation-list {
  margin: 0.6rem 0 0;
  padding-left: 1.25rem;
  max-width: 72ch;
}

.citation-list li {
  margin-bottom: 0.55rem;
  color: var(--ink-primary);
}

.guide-prose p {
  max-width: 72ch;
}

.data-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.data-table th,
.data-table td {
  text-align: left;
  padding: 0.7rem 0.85rem;
  border-bottom: 1px solid var(--border-hairline);
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

.data-table tbody tr:hover {
  background: var(--ca-ocean-soft);
}

.data-table th {
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--ink-strong);
  background: var(--ca-ocean-tint);
  border-bottom: 2px solid var(--ca-ocean-mid);
}

.claim-card {
  background: var(--ca-ocean-tint);
  border: 1px solid var(--ca-ocean-mid);
  border-radius: var(--radius-md);
  padding: 1.25rem 1.35rem;
}

.claim-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9rem;
}

.claim-form textarea {
  width: 100%;
  font: inherit;
  font-size: 0.9375rem;
  color: var(--ink-strong);
  background: var(--bg-surface);
  border: 1px solid #72717C;
  border-radius: var(--radius-sm);
  padding: 0.6rem 0.75rem;
  resize: vertical;
}

.claim-checkbox {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  margin-top: 1rem;
  font-size: 0.9rem;
  color: var(--ink-primary);
  cursor: pointer;
}

.claim-checkbox input[type="checkbox"] {
  margin-top: 0.22rem;
  flex-shrink: 0;
  accent-color: var(--ca-blue);
}

.claim-hp {
  position: absolute;
  left: -10000px;
  top: auto;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

.claim-steps {
  margin: 0.75rem 0 0;
  padding-left: 1.25rem;
  display: grid;
  gap: 0.55rem;
  font-size: 0.9375rem;
  color: var(--ink-secondary);
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 1.75rem;
  gap: 1rem;
}

/* Accessible Data Visuals & 58-County Choropleth Map */
.viz-panel {
  margin-bottom: 1.5rem;
}

.viz-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem 1.25rem;
  margin-bottom: 1.1rem;
}

.viz-header h2 {
  margin-bottom: 0.25rem;
}

.viz-subtitle {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--ink-secondary);
  max-width: 68ch;
}

.viz-lens-group {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.viz-lens-btn {
  appearance: none;
  background: var(--bg-surface);
  color: var(--ca-blue);
  border: 1px solid var(--ca-blue);
  border-radius: var(--radius-sm);
  padding: 0.42rem 0.85rem;
  font-size: 0.875rem;
  font-weight: 600;
  font-family: var(--font-sans);
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.viz-lens-btn:hover {
  border-color: var(--ca-blue-hover);
  color: var(--ca-blue-hover);
  background: var(--ca-ocean-tint);
}

.viz-lens-btn.is-active {
  background: var(--ca-blue);
  border-color: var(--ca-blue);
  color: #FFFFFF;
}

.viz-map-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 1.5rem;
  align-items: start;
}

.viz-map-canvas-wrap {
  background: var(--ca-ocean-soft);
  border: 1px solid var(--bg-muted);
  border-radius: var(--radius-sm);
  padding: 1rem;
}

.viz-ca-map {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  margin: 0 auto;
}

.ca-county-link path,
.ca-county-empty path {
  transition: opacity 0.12s ease, stroke-width 0.12s ease;
}

.ca-county-link:hover path,
.ca-county-link:focus path,
.ca-county-link.is-locked path,
.ca-county-empty:hover path,
.ca-county-empty:focus path,
.ca-county-empty.is-locked path {
  stroke: var(--ca-slate-deep);
  stroke-width: 2.2;
}

.viz-readout-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.viz-reset-lock {
  appearance: none;
  background: var(--bg-surface);
  color: var(--ca-blue);
  border: 1px solid var(--ca-ocean-mid);
  border-radius: var(--radius-sm);
  padding: 0.2rem 0.55rem;
  font-size: 0.78125rem;
  font-weight: 600;
  font-family: var(--font-sans);
  cursor: pointer;
}

.viz-reset-lock:hover {
  background: var(--bg-subtle);
  border-color: var(--ca-blue);
}

.viz-chip-btn.is-active {
  background: var(--ca-blue);
  border-color: var(--ca-blue);
  color: #FFFFFF;
}

.ca-county-link:focus,
.ca-county-empty:focus {
  outline: none;
}

.viz-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem 0.9rem;
  margin-top: 0.85rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--border-hairline);
  font-size: 0.8125rem;
  color: var(--ink-secondary);
}

.viz-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.viz-swatch {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 2px;
  border: 1px solid rgba(31, 34, 41, 0.18);
  flex-shrink: 0;
}

.viz-map-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.viz-readout-card {
  background: var(--ca-ocean-tint);
  border: 1px solid #C5DCE6;
  border-radius: var(--radius-sm);
  padding: 1.15rem 1.2rem;
}

.viz-readout-title {
  font-size: 1.2rem;
  margin-bottom: 0.2rem;
}

.viz-readout-sub {
  margin: 0 0 0.85rem;
  font-size: 0.84375rem;
  color: var(--ink-secondary);
}

.viz-readout-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin: 0 0 0.9rem;
}

.viz-readout-grid dt {
  font-size: 0.78125rem;
  color: var(--ink-secondary);
  font-weight: 600;
}

.viz-readout-grid dd {
  margin: 0.1rem 0 0;
  font-size: 1.0625rem;
  font-weight: 700;
  color: var(--ink-strong);
}

.viz-readout-note,
.viz-readout-empty {
  margin: 0;
  font-size: 0.875rem;
  color: var(--ink-secondary);
}

.viz-readout-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.85rem;
}

.viz-quick-jump {
  border-top: 1px solid var(--border-hairline);
  padding: 0.9rem 0 0;
}

.viz-quick-label {
  display: block;
  font-size: 0.8125rem;
  color: var(--ink-strong);
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.viz-quick-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.viz-chip-btn {
  appearance: none;
  background: var(--bg-surface);
  color: var(--ca-blue);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.32rem 0.65rem;
  font-size: 0.84375rem;
  font-weight: 600;
  font-family: var(--font-sans);
  cursor: pointer;
}

.viz-chip-btn:hover {
  border-color: var(--ca-blue);
  color: var(--ca-blue-hover);
  background: var(--ca-ocean-tint);
}

.viz-figure {
  margin: 0;
}

.viz-svg-full {
  display: block;
  width: 100%;
  height: auto;
}

.viz-paradox-mobile {
  display: none;
}

.viz-mbar-group + .viz-mbar-group {
  margin-top: 0.85rem;
}

.viz-mbar-label {
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--ink-strong);
  margin-bottom: 0.35rem;
}

.viz-mbar-track {
  display: flex;
  width: 100%;
  height: 30px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  gap: 2px;
}

.viz-mbar-seg {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #FFFFFF;
  font-size: 0.78125rem;
  font-weight: 700;
  white-space: nowrap;
}

.svg-row-label {
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 700;
  fill: #1F2229;
}

.svg-bar-pct {
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 700;
  fill: #FFFFFF;
}

.svg-cite-code {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  fill: #046B99;
}

.svg-cite-title {
  font-family: var(--font-sans);
  font-size: 11.5px;
  fill: #4A4958;
}

.svg-cite-val {
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 700;
  fill: #1F2229;
}

.svg-axis-note {
  font-family: var(--font-sans);
  font-size: 11px;
  fill: #5E5D6B;
}

.svg-axis-year {
  font-family: var(--font-mono);
  font-size: 11.5px;
  fill: #4A4958;
}

.svg-standing-label {
  font-family: var(--font-sans);
  font-size: 11.5px;
  font-weight: 700;
}

.viz-dot-swatch {
  display: inline-block;
  width: 11px;
  height: 11px;
  border-radius: 999px;
  flex-shrink: 0;
}

.viz-ring-swatch {
  display: inline-block;
  width: 11px;
  height: 11px;
  border-radius: 999px;
  border: 2px solid var(--ink-muted);
  background: var(--bg-surface);
  flex-shrink: 0;
}

.viz-diamond-swatch {
  display: inline-block;
  width: 9px;
  height: 9px;
  transform: rotate(45deg);
  margin: 0 2px;
  flex-shrink: 0;
}

.viz-tick-swatch {
  display: inline-block;
  width: 2.5px;
  height: 12px;
  background: var(--ca-blue);
  margin: 0 3px;
  flex-shrink: 0;
}

/* On-Demand Neighborhood Map & Compare Matrix */
.viz-map-toggle-panel {
  margin-bottom: 1.25rem;
  padding: 0.9rem 1.25rem;
  background: var(--bg-subtle);
}

.viz-map-toggle-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.viz-map-toggle-meta {
  display: block;
  font-size: 0.875rem;
  color: var(--ink-secondary);
}

.viz-map-bar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.map-open-full-link {
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  min-height: 36px;
}

.viz-map-body {
  margin-top: 0.9rem;
}

.map-embed-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.55rem;
}

.map-style-switch {
  display: inline-flex;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--bg-surface);
}

.map-style-btn {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--ink-secondary);
  padding: 0.35rem 0.75rem;
  font-size: 0.8125rem;
  font-weight: 600;
  font-family: var(--font-sans);
  cursor: pointer;
  transition: background-color 0.14s ease, color 0.14s ease;
}

.map-style-btn + .map-style-btn {
  border-left: 1px solid var(--border-hairline);
}

.map-style-btn:hover {
  background: var(--ca-ocean-tint);
  color: var(--ca-blue-hover);
}

.map-style-btn.is-active {
  background: var(--ca-blue);
  color: #FFFFFF;
}

.viz-leaflet-canvas {
  width: 100%;
  height: 420px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  background: var(--ca-ocean-soft);
  overflow: hidden;
  position: relative;
}

.map-loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 220px;
  padding: 1.25rem;
  font-size: 0.9375rem;
  color: var(--ink-secondary);
}

.viz-map-fallback {
  padding: 0.75rem;
}

/* MapLibre GL Civic Overrides (Flat CA.gov Oceanside Popups & Controls) */
.maplibregl-map {
  font-family: var(--font-sans);
}

.maplibregl-popup-content {
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 0.85rem 0.95rem;
  box-shadow: 0 3px 12px rgba(31, 34, 41, 0.12);
  color: var(--ink-primary);
}

.maplibregl-popup-close-button {
  font-size: 1.15rem;
  color: var(--ink-secondary);
  padding: 0.2rem 0.45rem;
  line-height: 1;
}

.maplibregl-popup-close-button:hover {
  background: var(--bg-muted);
  color: var(--ink-strong);
}

.map-hover-tooltip .maplibregl-popup-content {
  padding: 0.35rem 0.55rem;
  font-size: 0.78125rem;
  line-height: 1.3;
  pointer-events: none;
}

.map-hover-tooltip .maplibregl-popup-content strong {
  display: block;
  color: var(--ink-strong);
}

.map-hover-tooltip .maplibregl-popup-content span {
  color: var(--ink-secondary);
}

.maplibregl-ctrl-group {
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  box-shadow: none;
}

.map-popup {
  font-family: var(--font-sans);
  font-size: 0.84375rem;
  line-height: 1.45;
  color: var(--ink-primary);
  min-width: 220px;
}

.map-popup-kicker {
  font-size: 0.71875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ca-blue);
  margin-bottom: 0.15rem;
}

.map-popup-title {
  font-size: 0.9375rem;
  font-weight: 700;
  line-height: 1.25;
  padding-right: 1.1rem;
}

.map-popup-title a {
  color: var(--ca-blue);
  text-decoration: none;
}

.map-popup-title a:hover {
  text-decoration: underline;
}

.map-popup-meta {
  color: var(--ink-secondary);
  font-size: 0.8125rem;
  margin-top: 0.2rem;
}

.map-popup-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-top: 0.45rem;
}

.map-popup-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.35rem;
  margin: 0.55rem 0 0;
  padding: 0.45rem 0;
  border-top: 1px solid var(--border-hairline);
  border-bottom: 1px solid var(--border-hairline);
}

.map-popup-grid dt {
  font-size: 0.71875rem;
  color: var(--ink-muted);
  font-weight: 600;
}

.map-popup-grid dd {
  margin: 0.05rem 0 0;
  font-size: 0.84375rem;
  font-weight: 700;
  color: var(--ink-strong);
}

.map-popup-val-alert {
  color: var(--danger-ink) !important;
}

.map-popup-val-good {
  color: var(--ok-ink) !important;
}

.map-popup-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem 0.75rem;
  margin-top: 0.55rem;
  font-size: 0.8125rem;
  font-weight: 600;
}

.map-popup-primary {
  font-weight: 700;
}

/* Facility Dossier Location Map Card */
.facility-mini-map {
  padding: 1.1rem 1.2rem;
}

.facility-mini-map-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.65rem;
}

.facility-mini-map-head h2 {
  margin: 0;
  font-size: 1.0625rem;
}

.facility-mini-map-sub {
  margin: 0.15rem 0 0;
  font-size: 0.8125rem;
  color: var(--ink-secondary);
}

.facility-mini-map-canvas {
  width: 100%;
  height: 260px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  background: var(--ca-ocean-soft);
  overflow: hidden;
  position: relative;
}

.facility-mini-map-actions {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.facility-mini-map-actions .btn-secondary {
  text-align: center;
  padding: 0.42rem 0.7rem;
  font-size: 0.84375rem;
  min-height: 38px;
}

/* Dedicated Full-Screen Interactive Map Explorer (/map) */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.map-explorer-shell {
  display: flex;
  flex-direction: column;
  background: var(--bg-paper);
}

.map-explorer-header {
  background: var(--ca-ocean-tint);
  border-bottom: 1px solid #C5DCE6;
  padding: 1.1rem 0 0.85rem;
}

.map-explorer-header-inner {
  max-width: 1440px;
}

.map-explorer-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem 1.25rem;
  margin-bottom: 0.75rem;
}

.map-explorer-title-row h1 {
  margin: 0;
  font-size: clamp(1.35rem, 2vw, 1.75rem);
  color: var(--ca-blue);
}

.map-explorer-lead {
  margin: 0.2rem 0 0;
  font-size: 0.90625rem;
  color: var(--ink-secondary);
}

.map-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.map-filter-search {
  flex: 1 1 250px;
  min-width: 210px;
}

.map-filter-search input {
  width: 100%;
  min-height: 40px;
  padding: 0.4rem 0.7rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  font-family: var(--font-sans);
  font-size: 0.90625rem;
  color: var(--ink-strong);
}

.map-filter-select-wrap select {
  min-height: 40px;
  padding: 0.4rem 0.65rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  font-family: var(--font-sans);
  font-size: 0.875rem;
  color: var(--ink-strong);
}

.map-pill-toggle {
  appearance: none;
  min-height: 40px;
  padding: 0.4rem 0.8rem;
  border: 1px solid var(--ca-blue);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--ca-blue);
  font-family: var(--font-sans);
  font-size: 0.84375rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.14s ease, color 0.14s ease;
}

.map-pill-toggle:hover {
  background: var(--ca-ocean-soft);
}

.map-pill-toggle.is-active {
  background: var(--ca-blue);
  color: #FFFFFF;
}

.map-reset-btn {
  min-height: 40px;
  padding: 0.4rem 0.8rem;
  font-size: 0.84375rem;
}

.map-metro-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.65rem;
}

.map-metro-label {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--ink-secondary);
  margin-right: 0.15rem;
}

.map-mobile-tabs {
  display: none;
  margin-top: 0.65rem;
}

.map-split-layout {
  display: grid;
  grid-template-columns: 390px minmax(0, 1fr);
  min-height: 620px;
  height: calc(100vh - 250px);
  max-height: 920px;
  border-bottom: 1px solid var(--border-hairline);
}

.map-sidebar {
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--border-hairline);
  background: var(--bg-subtle);
  min-height: 0;
}

.map-sidebar-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.65rem 0.85rem;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-hairline);
}

.map-sidebar-count {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--ink-strong);
}

.map-sidebar-sort select {
  padding: 0.28rem 0.5rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  color: var(--ink-strong);
}

.map-sidebar-list {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 0.65rem;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.map-sidebar-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-left: 3px solid transparent;
  border-radius: var(--radius-sm);
  padding: 0.7rem 0.8rem;
  cursor: pointer;
  transition: border-color 0.12s ease, background-color 0.12s ease;
}

.map-sidebar-card:hover {
  border-color: var(--ca-ocean-mid);
  border-left-color: var(--ca-blue);
}

.map-sidebar-card.is-active {
  border-color: var(--ca-blue);
  border-left-color: var(--ca-blue);
  background: var(--ca-ocean-soft);
}

.map-card-top {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
}

.map-card-dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  flex-shrink: 0;
  margin-top: 0.3rem;
}

.map-card-head {
  min-width: 0;
  flex: 1;
}

.map-card-title {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.25;
}

.map-card-title a {
  color: var(--ink-strong);
  text-decoration: none;
}

.map-card-title a:hover {
  color: var(--ca-blue);
  text-decoration: underline;
}

.map-sidebar-meta {
  font-size: 0.8125rem;
  color: var(--ink-secondary);
  margin-top: 0.15rem;
}

.map-card-stats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.65rem;
  margin-top: 0.45rem;
  font-size: 0.8125rem;
  color: var(--ink-primary);
  font-weight: 600;
}

.map-card-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-top: 0.5rem;
  padding-top: 0.45rem;
  border-top: 1px solid var(--bg-muted);
  font-size: 0.8125rem;
  font-weight: 600;
}

.map-load-more {
  text-align: center;
  padding: 0.35rem 0 0.75rem;
}

.map-empty-state {
  padding: 1.5rem 1rem;
  text-align: center;
  color: var(--ink-secondary);
  font-size: 0.9rem;
}

.map-stage {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--ca-ocean-soft);
}

.map-explorer-canvas {
  flex: 1 1 auto;
  width: 100%;
  min-height: 480px;
}

.map-floating-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  padding: 0.5rem 0.95rem;
  background: var(--bg-surface);
  border-top: 1px solid var(--border-hairline);
}

.map-floating-bar .viz-legend {
  margin-top: 0;
  padding-top: 0;
  border-top: 0;
  justify-content: flex-start;
}

.map-mobile-sheet {
  display: none;
}

@media (max-width: 960px) {
  .map-mobile-tabs {
    display: inline-flex;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    overflow: hidden;
    background: var(--bg-surface);
  }
  .map-split-layout {
    grid-template-columns: 1fr;
    height: auto;
    max-height: none;
    min-height: 520px;
  }
  .map-explorer-shell[data-active-mobile-view="map"] .map-sidebar {
    display: none;
  }
  .map-explorer-shell[data-active-mobile-view="list"] .map-stage {
    display: none;
  }
  .map-sidebar {
    border-right: 0;
    max-height: 75vh;
  }
  .map-explorer-canvas {
    height: 62vh;
    min-height: 420px;
  }
  .map-mobile-sheet:not([hidden]) {
    display: block;
    background: var(--bg-surface);
    border-top: 2px solid var(--ca-blue);
    padding: 0.75rem 1rem;
  }
  .map-mobile-sheet-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .map-mobile-sheet-close {
    appearance: none;
    border: 0;
    background: transparent;
    font-size: 1.35rem;
    line-height: 1;
    color: var(--ink-secondary);
    cursor: pointer;
    padding: 0 0.25rem;
  }
}

.compare-btn {
  appearance: none;
  background: var(--bg-surface);
  color: var(--ca-blue);
  border: 1px solid var(--ca-blue);
  border-radius: var(--radius-sm);
  padding: 0.3rem 0.7rem;
  font-size: 0.8125rem;
  font-weight: 600;
  font-family: var(--font-sans);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.actions-row .compare-btn {
  min-height: 44px;
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
}

.compare-btn:hover {
  background: var(--ca-ocean-tint);
  color: var(--ca-blue-hover);
}

.compare-btn.is-selected {
  background: var(--ca-blue);
  border-color: var(--ca-blue);
  color: #FFFFFF;
}

.compare-tray {
  position: sticky;
  bottom: 0;
  z-index: 90;
  background: var(--ca-slate);
  color: #FFFFFF;
  border-top: 3px solid var(--ca-gold);
  padding: 0.75rem 0;
  box-shadow: 0 -2px 10px rgba(31, 34, 41, 0.14);
}

.compare-tray-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.compare-tray-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.875rem;
}

.compare-tray-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.24);
  color: #FFFFFF;
  border-radius: var(--radius-sm);
  padding: 0.22rem 0.55rem;
  font-size: 0.8125rem;
  font-weight: 600;
}

.compare-tray-x {
  appearance: none;
  border: none;
  background: transparent;
  color: #DCE5EC;
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
  padding: 0 0.1rem;
}

.compare-tray-x:hover {
  color: var(--ca-gold);
}

.compare-tray-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.compare-tray .btn-secondary {
  background: transparent;
  color: #FFFFFF;
  border-color: rgba(255, 255, 255, 0.45);
}

.compare-tray .btn-secondary:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: var(--ca-gold);
  color: #FFFFFF;
}

.compare-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
  align-items: flex-end;
}

.compare-table th[scope="row"] {
  background: var(--bg-subtle);
  color: var(--ink-strong);
  font-size: 0.84375rem;
  font-weight: 700;
  white-space: nowrap;
}

.compare-clean-cell {
  color: var(--ok-ink);
  font-weight: 700;
}

.compare-remove-link {
  font-size: 0.78125rem;
  font-weight: 600;
  color: var(--ink-muted);
}

.viz-tier-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.85rem 1.25rem;
  margin-top: 1rem;
  padding-top: 0.95rem;
  border-top: 1px solid var(--border-hairline);
}

.viz-tier-card {
  background: transparent;
  padding: 0.2rem 0;
}

.viz-tier-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.9375rem;
  color: var(--ink-strong);
}

.viz-tier-range {
  font-size: 0.78125rem;
  color: var(--ink-muted);
  margin-left: auto;
}

.viz-tier-nums {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
  margin: 0.65rem 0;
}

.viz-tier-k {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--ink-muted);
}

.viz-tier-v {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--ink-strong);
}

.viz-tier-pct {
  font-weight: 500;
  color: var(--ink-secondary);
}

.viz-tier-link {
  font-size: 0.875rem;
  font-weight: 600;
}

.viz-card-note {
  margin: 0.35rem 0 0;
  font-size: 0.84375rem;
  color: var(--ink-secondary);
}

.viz-table-sub {
  font-size: 0.84375rem;
  color: var(--ink-secondary);
  margin-top: 0.15rem;
}

.viz-tour-q {
  font-size: 0.875rem;
  color: var(--ink-primary);
}

/* CA.gov V6 Clean Light Footer */
.site-footer {
  border-top: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--ink-secondary);
  font-size: 0.9rem;
}

.footer-inner {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 1.5rem 2.5rem;
  align-items: start;
  padding-top: 2.25rem;
  padding-bottom: 2rem;
}

.footer-title {
  display: block;
  font-size: 1rem;
  font-weight: 700;
  color: var(--ink-strong);
  margin-bottom: 0.45rem;
}

.footer-provenance p {
  margin: 0;
  color: var(--ink-secondary);
  max-width: 64ch;
  line-height: 1.55;
  font-size: 0.875rem;
}

.footer-links-col {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.footer-links-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem 1.25rem;
}

.site-footer a {
  color: var(--ca-blue);
  font-weight: 600;
  text-decoration: none;
}

.site-footer a:hover {
  color: var(--ca-blue-hover);
  text-decoration: underline;
}

.footer-links-agent a {
  color: var(--ink-muted);
  font-size: 0.8125rem;
  font-weight: 500;
}

.footer-links-agent a:hover {
  color: var(--ca-blue);
}

.footer-bottom {
  background: var(--bg-subtle);
  border-top: 1px solid var(--bg-muted);
  padding: 0.9rem 0;
  font-size: 0.8125rem;
  color: var(--ink-muted);
}

.footer-bottom-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 1.5rem;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}

/* Responsive Breakpoints */
@media (max-width: 1080px) {
  .card-metrics {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.5rem 1rem;
    flex-basis: 100%;
  }
}

@media (max-width: 900px) {
  .search-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .stats-strip,
  .dossier-kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .dossier-kpi-cell + .dossier-kpi-cell {
    border-left: none;
    padding-left: 0;
  }
  .dossier-grid,
  .viz-map-layout,
  .footer-inner {
    grid-template-columns: 1fr;
  }
  .viz-tier-cards {
    grid-template-columns: 1fr;
  }
  .card-metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .facility-card-top {
    flex-wrap: wrap;
  }
  .facility-card-top > .badges {
    flex-shrink: 1;
    justify-content: flex-start;
    max-width: 100%;
  }
}

@media (max-width: 600px) {
  .container {
    padding: 0 1rem;
  }
  .utility-header {
    font-size: 0.75rem;
  }
  .utility-inner {
    min-height: 0;
    padding-top: 0.35rem;
    padding-bottom: 0.35rem;
  }
  .utility-disclaimer,
  .utility-sep,
  .utility-meta {
    display: none;
  }
  .utility-brand {
    gap: 0.25rem;
  }
  .header-inner {
    min-height: 0;
    gap: 0;
  }
  .brand {
    padding: 0.65rem 0 0.4rem;
    gap: 0.6rem;
  }
  .brand-rule {
    height: 24px;
    width: 3px;
  }
  .brand-title {
    font-size: 1.125rem;
  }
  .brand-sub {
    display: none;
  }
  .site-nav {
    flex-wrap: nowrap;
    justify-content: space-between;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    width: 100%;
    gap: 0.1rem;
    scrollbar-width: none;
  }
  .site-nav::-webkit-scrollbar {
    display: none;
  }
  .site-nav a {
    padding: 0.45rem 0.32rem;
    font-size: 0.8125rem;
    white-space: nowrap;
    border-bottom-width: 3px;
  }
  .hero-band {
    padding: 0.85rem 0 1rem;
  }
  .hero-header {
    margin-bottom: 0.75rem;
  }
  .hero-header h1 {
    font-size: 1.4rem;
    margin-bottom: 0.3rem;
  }
  .hero-header .lead {
    font-size: 0.875rem;
    line-height: 1.4;
    margin-bottom: 0.55rem;
  }
  .hero-summary-strip {
    gap: 0.2rem 0.85rem;
    padding-top: 0.5rem;
    font-size: 0.78125rem;
  }
  .hero-summary-item strong {
    font-size: 0.875rem;
  }
  .search-card {
    padding: 0.75rem 0.85rem;
  }
  .search-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.45rem 0.6rem;
  }
  .field {
    gap: 0.15rem;
  }
  .field label {
    font-size: 0.75rem;
  }
  .field input[type="text"],
  .field input[type="search"],
  .field input[type="number"],
  .field input[type="email"],
  .field input[type="tel"],
  .field select {
    min-height: 38px;
    padding: 0.3rem 0.5rem;
    font-size: 0.84375rem;
  }
  .filter-bar-footer {
    margin-top: 0.6rem;
    padding-top: 0.6rem;
    gap: 0.5rem;
  }
  .search-meta-bar {
    margin-top: 0.6rem;
    padding-top: 0.6rem;
  }
  .viz-paradox-desktop {
    display: none;
  }
  .viz-paradox-mobile {
    display: block;
  }
  .checkbox-row {
    gap: 0.35rem 0.85rem;
  }
  .checkbox-label {
    font-size: 0.8125rem;
  }
  .btn-primary,
  .btn-secondary,
  .actions-row .compare-btn {
    min-height: 40px;
    padding: 0.45rem 0.9rem;
    font-size: 0.875rem;
  }
  .claim-grid,
  .stats-strip-2,
  .viz-readout-grid {
    grid-template-columns: 1fr;
  }
  .viz-leaflet-canvas {
    height: 300px;
  }
  .card-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem 0.85rem;
  }
  .site-main {
    padding: 1.35rem 0 2.75rem;
  }
  .home-body {
    padding-top: 1.35rem;
  }
}

/* Source Verification Drawer, Provenance Footnotes & SHA-256 Pills */
.verify-drawer {
  margin-top: 1rem;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
}

.verify-drawer-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 0.75rem;
  padding: 0.65rem 0.9rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--ca-blue);
  cursor: pointer;
  list-style: none;
}

.verify-drawer-summary::-webkit-details-marker {
  display: none;
}

.verify-drawer-summary > span:first-child::before {
  content: "+";
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.15rem;
  height: 1.15rem;
  margin-right: 0.45rem;
  border: 1px solid var(--ca-blue);
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
  line-height: 1;
  flex-shrink: 0;
}

.verify-drawer[open] > .verify-drawer-summary > span:first-child::before {
  content: "−";
}

.verify-drawer-summary > span:first-child {
  display: inline-flex;
  align-items: center;
}

.verify-drawer-hint {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--ink-secondary);
}

.verify-drawer-body {
  padding: 0.75rem 0.95rem 0.9rem;
  border-top: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  border-radius: 0 0 var(--radius-md) var(--radius-md);
}

.verify-drawer-lead {
  margin: 0 0 0.65rem;
  font-size: 0.84375rem;
  color: var(--ink-secondary);
}

.verify-receipt-grid {
  display: grid;
  grid-template-columns: minmax(150px, 210px) 1fr;
  gap: 0.4rem 0.85rem;
  margin: 0;
  font-size: 0.84375rem;
}

.verify-receipt-grid dt {
  font-weight: 600;
  color: var(--ink-strong);
}

.verify-receipt-grid dd {
  margin: 0;
  color: var(--ink-secondary);
}

.verify-drawer-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-top: 0.75rem;
  padding-top: 0.6rem;
  border-top: 1px solid var(--border-hairline);
  font-size: 0.8125rem;
  font-weight: 600;
}

.source-footnote {
  margin: 0.75rem 0 0;
  padding-top: 0.55rem;
  border-top: 1px solid var(--border-hairline);
  font-size: 0.78125rem;
  color: var(--ink-muted);
}

.provenance-dispute-box {
  margin-top: 0.95rem;
  padding-top: 0.8rem;
  border-top: 1px solid var(--border-hairline);
  font-size: 0.825rem;
}

.provenance-dispute-box strong {
  display: block;
  color: var(--ink-strong);
  margin-bottom: 0.2rem;
}

.provenance-dispute-box p {
  margin: 0 0 0.55rem;
  color: var(--ink-secondary);
}

.sha-pill {
  display: inline-block;
  margin-top: 0.2rem;
  padding: 0.12rem 0.42rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background: var(--bg-subtle);
  font-size: 0.72rem;
  color: var(--ink-secondary);
}

@media (max-width: 640px) {
  .verify-receipt-grid {
    grid-template-columns: 1fr;
    gap: 0.2rem;
  }
  .verify-receipt-grid dd {
    margin-bottom: 0.45rem;
  }
}

@media print {
  .utility-header,
  .site-nav,
  .compare-tray,
  .compare-btn,
  .search-card,
  .presets,
  .pagination,
  .viz-map-toggle-panel {
    display: none !important;
  }
  body {
    background: #FFFFFF;
    color: #000000;
  }
  .panel,
  .facility-card {
    break-inside: avoid;
  }
}
`;
