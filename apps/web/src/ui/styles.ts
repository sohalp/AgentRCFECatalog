export const DESIGN_SYSTEM_CSS = `/* California RCFE Catalog — California Civic Design System (CA.gov Oceanside v6.6) */
:root {
  /* CA.gov State Web Template v6.6 Oceanside Tokens */
  --ca-gold: #FDB81E;
  --ca-gold-soft: #FFF7DF;
  --ca-blue: #046B99;
  --ca-blue-hover: #035275;
  --ca-blue-deep: #023E58;
  --ca-slate: #323A45;
  --ca-slate-deep: #242A32;
  --ca-ocean-tint: #EEF8FB;
  --ca-ocean-mid: #87B8CE;
  --ca-ocean-muted: #4993B5;

  /* Neutrals & Surfaces */
  --bg-paper: #FAFAFA;
  --bg-surface: #FFFFFF;
  --bg-subtle: #F2F5F7;
  --border-hairline: #D4D9DE;
  --border-strong: #9EB5C0;
  --ink-primary: #1F2229;
  --ink-secondary: #424B54;
  --ink-muted: #5A6570;

  /* Semantic Aliases */
  --brand-primary: var(--ca-blue);
  --brand-hover: var(--ca-blue-hover);
  --brand-tint: var(--ca-ocean-tint);
  --brand-border: var(--ca-ocean-mid);

  /* Compliance & State Semantics */
  --ok-bg: #E6F4EA;
  --ok-ink: #116638;
  --ok-border: #A5D6B7;
  --alw-bg: #EEF8FB;
  --alw-ink: #035275;
  --alw-border: #87B8CE;
  --warn-bg: #FEF6E0;
  --warn-ink: #7A4B00;
  --warn-border: #E8B949;
  --danger-bg: #FDECEC;
  --danger-ink: #9E1B1B;
  --danger-border: #E5A0A0;

  /* Typography — Public Sans (CA.gov Standard) + JetBrains Mono */
  --font-sans: "Public Sans", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-serif: var(--font-sans);
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  /* Radii, Shadows & Layout */
  --radius-sm: 4px;
  --radius-md: 6px;
  --shadow-sm: 0 1px 3px rgba(31, 34, 41, 0.06);
  --shadow-card: 0 2px 8px rgba(4, 107, 153, 0.07);
  --max-width: 1220px;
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
  outline: 2.5px solid var(--ca-blue);
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(253, 184, 30, 0.45);
}

.skip-link {
  position: absolute;
  left: -9999px;
  top: 0;
  background: var(--ca-slate);
  color: #FFFFFF;
  border: 2px solid var(--ca-gold);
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

/* CA.gov Inline SVG Icons (@cagov/ds-icons) */
.ca-ico {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: -0.18em;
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

/* CA.gov Utility Header Bar */
.utility-header {
  background: var(--ca-slate);
  color: #E8EEF3;
  border-bottom: 3px solid var(--ca-gold);
  font-size: 0.8125rem;
  line-height: 1.35;
}

.utility-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 1.25rem;
  padding-top: 0.45rem;
  padding-bottom: 0.45rem;
}

.utility-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  color: #D0D9E2;
}

.utility-brand strong {
  color: #FFFFFF;
  font-weight: 700;
}

.utility-bear {
  color: var(--ca-gold);
  vertical-align: middle;
}

.utility-meta {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.9rem;
  color: #D7E0E8;
  font-size: 0.75rem;
  font-weight: 600;
}

.utility-sync {
  color: var(--ca-gold);
  font-weight: 600;
}

/* Primary Masthead & Tab Navigation */
.site-header {
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-hairline);
}

.header-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  min-height: 74px;
}

.brand {
  text-decoration: none;
  color: var(--ink-primary);
  display: inline-flex;
  align-items: center;
  gap: 0.85rem;
  padding: 0.75rem 0;
}

.brand:hover {
  color: var(--ink-primary);
}

.brand-emblem {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md);
  background: var(--ca-ocean-tint);
  border: 1.5px solid var(--ca-ocean-mid);
  display: inline-grid;
  place-items: center;
  color: var(--ca-blue);
  position: relative;
  flex-shrink: 0;
}

.brand-emblem::after {
  content: "";
  position: absolute;
  bottom: -3px;
  right: -3px;
  width: 11px;
  height: 11px;
  border-radius: 999px;
  background: var(--ca-gold);
  border: 2px solid var(--bg-surface);
}

.brand-state-svg {
  vertical-align: middle;
}

.brand-text {
  display: flex;
  flex-direction: column;
}

.brand-title {
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--ca-slate);
  letter-spacing: -0.02em;
  line-height: 1.15;
}

.brand-sub {
  font-size: 0.78125rem;
  color: var(--ink-muted);
  margin-top: 0.1rem;
}

.site-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0.2rem;
}

.site-nav a {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.75rem 0.9rem;
  color: var(--ca-slate);
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 600;
  border-bottom: 4px solid transparent;
  transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
}

.site-nav a:hover {
  color: var(--ca-blue);
  background: var(--ca-ocean-tint);
  border-bottom-color: var(--ca-ocean-mid);
}

.site-nav a.is-active {
  color: var(--ca-blue);
  border-bottom-color: var(--ca-gold);
  background: var(--ca-ocean-tint);
}

/* Main Content Regions */
.site-main {
  padding: 1.85rem 0 3.5rem;
}

.site-main-flush {
  padding: 0 0 3.5rem;
}

.home-body {
  padding-top: 1.65rem;
}

/* Typography Scale (Fixed rem scale for Operate mode) */
h1, h2, h3 {
  font-family: var(--font-sans);
  color: var(--ca-slate);
  letter-spacing: -0.02em;
  margin-top: 0;
  text-wrap: balance;
}

h1 {
  font-size: 1.75rem;
  font-weight: 800;
  line-height: 1.2;
  margin-bottom: 0.45rem;
}

h2 {
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1.28;
  margin-bottom: 0.65rem;
}

h3 {
  font-size: 1.03125rem;
  font-weight: 700;
  line-height: 1.35;
  margin-bottom: 0.4rem;
}

.lead {
  color: var(--ink-secondary);
  font-size: 0.96875rem;
  max-width: 72ch;
  margin: 0 0 1.25rem;
}

/* Oceanside Full-Bleed Hero & Search Band (Home) */
.hero-band {
  background: var(--ca-ocean-tint);
  border-bottom: 1px solid var(--ca-ocean-mid);
  padding: 1.65rem 0 1.5rem;
}

.hero-top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.38fr);
  gap: 1.25rem 1.75rem;
  align-items: end;
  margin-bottom: 1.15rem;
}

.hero-top .lead {
  margin-bottom: 0;
  font-size: 0.9375rem;
  color: #2E424F;
}

/* Stats Strip */
.stats-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.hero-stats-strip {
  margin-bottom: 0;
}

.stat-box {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  padding: 0.78rem 0.9rem;
  box-shadow: var(--shadow-sm);
}

.hero-band .stat-box {
  border-color: var(--ca-ocean-mid);
}

.dossier-kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-top: 1.25rem;
  padding-top: 1rem;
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
  margin-top: 2rem;
}

.stat-label {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--ca-blue);
  line-height: 1.3;
  white-space: nowrap;
}

.stat-value {
  display: block;
  font-size: 1.35rem;
  font-weight: 800;
  color: var(--ca-slate);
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
  font-size: 0.75rem;
  color: var(--ink-muted);
  display: block;
  margin-top: 0.15rem;
}

/* Panels & Search Card */
.panel {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 1.25rem 1.35rem;
  margin-bottom: 1.35rem;
  box-shadow: var(--shadow-sm);
}

.search-card {
  background: var(--bg-surface);
  border: 1px solid var(--ca-ocean-mid);
  border-radius: var(--radius-md);
  padding: 1.15rem 1.25rem;
  box-shadow: var(--shadow-card);
  margin-bottom: 0;
}

.search-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.85rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field label {
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--ca-slate);
}

.field input[type="text"],
.field input[type="search"],
.field input[type="number"],
.field input[type="email"],
.field input[type="tel"],
.field select {
  width: 100%;
  min-height: 40px;
  padding: 0.45rem 0.7rem;
  border: 1.5px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--ink-primary);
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
  color: #63707C;
}

.filter-bar-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.85rem 1rem;
  margin-top: 0.95rem;
  padding-top: 0.95rem;
  border-top: 1px solid var(--border-hairline);
}

.checkbox-row {
  display: flex;
  flex-wrap: wrap;
  gap: 1.25rem;
  align-items: center;
}

.checkbox-label {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--ca-slate);
  cursor: pointer;
}

.checkbox-label input {
  width: 17px;
  height: 17px;
  accent-color: var(--ca-blue);
}

.actions-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}

.btn-primary {
  background: var(--ca-blue);
  color: #FFFFFF;
  border: 1.5px solid var(--ca-blue);
  border-radius: var(--radius-sm);
  padding: 0.55rem 1.15rem;
  min-height: 42px;
  font-family: inherit;
  font-size: 0.9rem;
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
  color: var(--ca-slate);
  border: 1.5px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.5rem 0.95rem;
  min-height: 42px;
  font-family: inherit;
  font-size: 0.875rem;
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
  border-color: var(--ca-blue);
  color: var(--ca-blue-hover);
}

.search-meta-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem 1rem;
  margin-top: 0.85rem;
  padding-top: 0.8rem;
  border-top: 1px solid #E6ECEF;
}

.presets {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  margin-top: 0.85rem;
  font-size: 0.8125rem;
  color: var(--ink-secondary);
}

.search-meta-bar .presets {
  margin-top: 0;
}

.preset-link {
  background: var(--ca-ocean-tint);
  border: 1px solid var(--ca-ocean-mid);
  border-radius: var(--radius-sm);
  padding: 0.24rem 0.65rem;
  color: var(--ca-blue-hover);
  text-decoration: none;
  font-weight: 600;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.preset-link:hover {
  background: #DCEFF6;
  border-color: var(--ca-blue);
  color: var(--ca-blue-deep);
}

.source-provenance-note {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.78125rem;
  color: #365060;
  font-weight: 500;
}

.source-provenance-note .ca-ico {
  color: var(--ca-blue);
}

/* Badges */
.badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  align-items: center;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.32rem;
  padding: 0.22rem 0.6rem;
  border-radius: var(--radius-sm);
  font-size: 0.75rem;
  font-weight: 700;
  border: 1px solid transparent;
  line-height: 1.3;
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
  gap: 0.3rem;
  background: var(--ca-slate);
  color: #FFFFFF;
  padding: 0.22rem 0.6rem;
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
}

.distance-pill .ca-ico {
  color: var(--ca-gold);
}

/* Alert Banners (Full border + leading icon, never one-sided bar) */
.alert-banner {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  border-radius: var(--radius-md);
  padding: 0.9rem 1.15rem;
  margin-bottom: 1.35rem;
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

/* Results List & Facility Cards */
.results-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.95rem;
}

.results-header h2 {
  margin-bottom: 0;
}

.results-meta {
  font-size: 0.875rem;
  color: var(--ink-secondary);
}

.facility-list {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.facility-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.facility-card:hover {
  border-color: var(--ca-ocean-mid);
  box-shadow: var(--shadow-card);
}

.facility-card-alert {
  border: 1.5px solid var(--danger-border);
}

.facility-card-alert:hover {
  border-color: #C85A5A;
}

.facility-card-body {
  padding: 1.05rem 1.25rem 0.95rem;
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

.facility-card-top > .badges {
  flex-shrink: 0;
  justify-content: flex-end;
}

.facility-name {
  font-size: 1.125rem;
  font-weight: 800;
  margin: 0 0 0.2rem;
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
  font-size: 0.875rem;
  color: var(--ink-muted);
  margin: 0;
}

.facility-summary-line {
  margin: 0.45rem 0 0;
  font-size: 0.875rem;
  color: var(--ca-slate);
  font-weight: 500;
  display: flex;
  align-items: flex-start;
  gap: 0.4rem;
}

.facility-summary-line .ca-ico {
  margin-top: 0.22rem;
}

.facility-summary-line-alert {
  color: var(--danger-ink);
  font-weight: 600;
}

.card-telemetry-band {
  background: #F6F8FA;
  border-top: 1px solid #E3E8EC;
  padding: 0.72rem 1.25rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem 1rem;
}

.card-metrics {
  display: grid;
  grid-template-columns: 98px 78px 96px 80px 98px;
  gap: 0.5rem 0.75rem;
  flex: 0 1 auto;
}

.metric-item {
  display: flex;
  flex-direction: column;
}

.metric-k {
  font-size: 0.71875rem;
  font-weight: 600;
  color: var(--ink-muted);
}

.metric-v {
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--ink-primary);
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
  gap: 0.7rem;
  font-size: 0.8125rem;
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
  color: var(--ca-slate);
}

.card-footer-cdss:hover {
  color: var(--ca-blue);
}

.guide-card-inner {
  padding: 1.15rem 1.25rem;
}

.guide-card-inner .card-footer-links {
  margin-top: 0.75rem;
  padding-top: 0.7rem;
  border-top: 1px solid var(--border-hairline);
}

/* Breadcrumbs & Dossier Two-Column Layout */
.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.84375rem;
  color: var(--ink-muted);
  margin-bottom: 0.9rem;
}

.breadcrumb a {
  font-weight: 600;
  text-decoration: none;
}

.breadcrumb a:hover {
  text-decoration: underline;
}

.dossier-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(290px, 1fr);
  gap: 1.35rem;
  align-items: start;
}

.dossier-grid > * {
  min-width: 0;
}

.kv-list {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 0.55rem 1.2rem;
  margin: 0;
  font-size: 0.9rem;
}

.kv-list dt {
  color: var(--ink-muted);
  font-weight: 600;
}

.kv-list dd {
  margin: 0;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--ink-primary);
  font-weight: 600;
}

.citation-list {
  margin: 0.55rem 0 0;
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
  font-size: 0.875rem;
}

.data-table th,
.data-table td {
  text-align: left;
  padding: 0.65rem 0.8rem;
  border-bottom: 1px solid var(--border-hairline);
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

.data-table tbody tr:hover {
  background: #F7FBFC;
}

.data-table th {
  font-size: 0.78125rem;
  font-weight: 700;
  color: var(--ca-slate);
  background: var(--ca-ocean-tint);
  border-bottom: 2px solid var(--ca-ocean-mid);
}

.claim-card {
  background: var(--ca-ocean-tint);
  border: 1px solid var(--ca-ocean-mid);
  border-radius: var(--radius-md);
  padding: 1.15rem 1.25rem;
}

.claim-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem;
}

.claim-form textarea {
  width: 100%;
  font: inherit;
  font-size: 0.9375rem;
  color: var(--ink-primary);
  background: var(--bg-surface);
  border: 1.5px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.6rem 0.75rem;
  resize: vertical;
}

.claim-checkbox {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  margin-top: 1rem;
  font-size: 0.875rem;
  color: var(--ink-primary);
  cursor: pointer;
}

.claim-checkbox input[type="checkbox"] {
  margin-top: 0.2rem;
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
  font-size: 0.925rem;
  color: var(--ink-secondary);
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 1.5rem;
  gap: 1rem;
}

/* Accessible Data Visuals & 58-County Choropleth Map */
.viz-panel {
  margin-bottom: 1.35rem;
}

.viz-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem 1.25rem;
  margin-bottom: 1rem;
}

.viz-header h2 {
  margin-bottom: 0.25rem;
}

.viz-subtitle {
  margin: 0;
  font-size: 0.9rem;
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
  color: var(--ca-slate);
  border: 1.5px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.42rem 0.8rem;
  font-size: 0.84375rem;
  font-weight: 700;
  font-family: var(--font-sans);
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.viz-lens-btn:hover {
  border-color: var(--ca-blue);
  color: var(--ca-blue);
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
  gap: 1.35rem;
  align-items: start;
}

.viz-map-canvas-wrap {
  background: #F6FAFC;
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
.ca-county-empty:hover path,
.ca-county-empty:focus path {
  stroke: var(--ca-slate-deep);
  stroke-width: 2.2;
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
  border-radius: var(--radius-sm);
  padding: 1.1rem 1.15rem;
}

.viz-readout-title {
  font-size: 1.2rem;
  margin-bottom: 0.2rem;
}

.viz-readout-sub {
  margin: 0 0 0.85rem;
  font-size: 0.8125rem;
  color: var(--ink-secondary);
}

.viz-readout-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin: 0 0 0.9rem;
}

.viz-readout-grid dt {
  font-size: 0.75rem;
  color: var(--ink-secondary);
  font-weight: 600;
}

.viz-readout-grid dd {
  margin: 0.1rem 0 0;
  font-size: 1.0625rem;
  font-weight: 800;
  color: var(--ca-slate);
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
  font-size: 0.78125rem;
  color: var(--ca-slate);
  font-weight: 700;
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
  color: var(--ca-slate);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.3rem 0.65rem;
  font-size: 0.8125rem;
  font-weight: 600;
  font-family: var(--font-sans);
  cursor: pointer;
}

.viz-chip-btn:hover {
  border-color: var(--ca-blue);
  color: var(--ca-blue);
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
  font-size: 0.84375rem;
  font-weight: 700;
  color: var(--ca-slate);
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
  font-size: 12.5px;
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
  fill: #424B54;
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
  fill: #5A6570;
}

.svg-axis-year {
  font-family: var(--font-mono);
  font-size: 11.5px;
  fill: #424B54;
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
  margin-bottom: 1.15rem;
  padding: 0.9rem 1.2rem;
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
  font-size: 0.85rem;
  color: var(--ink-secondary);
}

.viz-map-body {
  margin-top: 0.9rem;
}

.viz-leaflet-canvas {
  width: 100%;
  height: 380px;
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  background: #F6FAFC;
  overflow: hidden;
}

.viz-map-fallback {
  padding: 0.75rem;
}

.map-popup {
  font-family: var(--font-sans);
  font-size: 0.85rem;
  line-height: 1.45;
  color: var(--ink-primary);
  min-width: 190px;
}

.map-popup-meta {
  color: var(--ink-secondary);
  margin-top: 0.15rem;
}

.map-popup-stats {
  margin-top: 0.35rem;
}

.map-popup-links {
  display: flex;
  gap: 0.75rem;
  margin-top: 0.45rem;
  font-weight: 700;
}

.compare-btn {
  appearance: none;
  background: var(--bg-surface);
  color: var(--ca-blue);
  border: 1.5px solid var(--ca-blue);
  border-radius: var(--radius-sm);
  padding: 0.28rem 0.65rem;
  font-size: 0.8125rem;
  font-weight: 700;
  font-family: var(--font-sans);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.actions-row .compare-btn {
  min-height: 42px;
  padding: 0.5rem 0.95rem;
  font-size: 0.875rem;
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
  box-shadow: 0 -4px 16px rgba(31, 34, 41, 0.16);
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
  border-color: rgba(255, 255, 255, 0.38);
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
  background: #F6F8FA;
  color: var(--ca-slate);
  font-size: 0.825rem;
  font-weight: 700;
  white-space: nowrap;
}

.compare-clean-cell {
  color: var(--ok-ink);
  font-weight: 700;
}

.compare-remove-link {
  font-size: 0.75rem;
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
  font-size: 0.9rem;
  color: var(--ca-slate);
}

.viz-tier-range {
  font-size: 0.75rem;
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
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--ink-muted);
}

.viz-tier-v {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--ink-primary);
}

.viz-tier-pct {
  font-weight: 500;
  color: var(--ink-secondary);
}

.viz-tier-link {
  font-size: 0.85rem;
  font-weight: 700;
}

.viz-card-note {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: var(--ink-secondary);
}

.viz-table-sub {
  font-size: 0.8125rem;
  color: var(--ink-secondary);
  margin-top: 0.15rem;
}

.viz-tour-q {
  font-size: 0.85rem;
  color: var(--ink-primary);
}

/* CA.gov Civic Slate Footer */
.site-footer {
  border-top: 4px solid var(--ca-gold);
  background: var(--ca-slate);
  color: #D7E0E8;
  padding: 2rem 0;
  font-size: 0.875rem;
}

.footer-inner {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: 1.5rem 2.5rem;
  align-items: start;
}

.footer-provenance-head {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  color: #FFFFFF;
  margin-bottom: 0.45rem;
}

.footer-ico {
  color: var(--ca-gold);
}

.footer-provenance p {
  margin: 0;
  color: #C8D3DD;
  max-width: 66ch;
  line-height: 1.55;
}

.footer-links-col {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.footer-links-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem 1.15rem;
}

.site-footer a {
  color: #FFFFFF;
  font-weight: 600;
  text-decoration: none;
}

.site-footer a:hover {
  color: var(--ca-gold);
  text-decoration: underline;
}

.footer-links-agent a {
  color: #B4D7E7;
  font-size: 0.8125rem;
  font-weight: 500;
}

.footer-credit {
  margin: 0.35rem 0 0;
  font-size: 0.78125rem;
  color: #A4B3C1;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}

/* Responsive Breakpoints */
@media (max-width: 1024px) {
  .hero-top {
    grid-template-columns: 1fr;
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
    flex-basis: 100%;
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
    font-size: 0.72rem;
    line-height: 1.3;
  }
  .utility-inner {
    padding-top: 0.32rem;
    padding-bottom: 0.32rem;
  }
  .utility-meta {
    display: none;
  }
  .header-inner {
    min-height: 0;
    gap: 0.2rem;
  }
  .brand {
    padding: 0.45rem 0 0.2rem;
    gap: 0.55rem;
  }
  .brand-emblem {
    width: 32px;
    height: 32px;
  }
  .brand-title {
    font-size: 1.03125rem;
  }
  .brand-sub {
    display: none;
  }
  .site-nav {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.1rem;
    width: 100%;
    padding-bottom: 0.15rem;
  }
  .site-nav a {
    justify-content: center;
    padding: 0.3rem 0.25rem;
    font-size: 0.8125rem;
    border-bottom-width: 3px;
  }
  .hero-band {
    padding: 0.45rem 0 0.55rem;
  }
  .hero-top {
    gap: 0.35rem;
    margin-bottom: 0.4rem;
  }
  .hero-top h1 {
    font-size: 1.125rem;
    margin-bottom: 0.12rem;
  }
  .hero-top .lead {
    font-size: 0.765rem;
    line-height: 1.3;
  }
  .hero-stats-strip {
    gap: 0.25rem;
  }
  .hero-stats-strip .stat-box {
    padding: 0.24rem 0.45rem;
  }
  .hero-stats-strip .stat-label {
    font-size: 0.6875rem;
  }
  .hero-stats-strip .stat-value {
    font-size: 0.925rem;
    margin-top: 0.02rem;
  }
  .hero-stats-strip .stat-note {
    display: none;
  }
  .search-card {
    padding: 0.5rem 0.6rem;
  }
  .search-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.3rem 0.45rem;
  }
  .field {
    gap: 0.12rem;
  }
  .field label {
    font-size: 0.71rem;
  }
  .field input[type="text"],
  .field input[type="search"],
  .field input[type="number"],
  .field input[type="email"],
  .field input[type="tel"],
  .field select {
    min-height: 42px;
    padding: 0.35rem 0.45rem;
    font-size: 0.8125rem;
  }
  .filter-bar-footer {
    margin-top: 0.4rem;
    padding-top: 0.4rem;
    gap: 0.35rem;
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
    font-size: 0.78125rem;
  }
  .btn-primary,
  .btn-secondary,
  .actions-row .compare-btn {
    min-height: 40px;
    padding: 0.42rem 0.85rem;
    font-size: 0.84375rem;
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
  }
  .site-main {
    padding: 1.25rem 0 2.5rem;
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
  .site-footer {
    background: #FFFFFF;
    color: #1F2229;
    border-top: 1px solid #9EB5C0;
  }
  .site-footer a {
    color: #046B99;
  }
  .panel,
  .facility-card {
    box-shadow: none;
    break-inside: avoid;
  }
}
`;
