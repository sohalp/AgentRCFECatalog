export const DESIGN_SYSTEM_CSS = `/* California RCFE Catalog — Calm Civic-Healthcare Design System */
:root {
  --bg-paper: #FAF9F6;
  --bg-surface: #FFFFFF;
  --bg-subtle: #F3F1EC;
  --border-hairline: #E5E2DC;
  --border-strong: #CFC9BE;
  --ink-primary: #1C1917;
  --ink-secondary: #57534E;
  --ink-muted: #78716C;
  --brand-primary: #0F5132;
  --brand-hover: #0B3D26;
  --brand-tint: #E8F3EC;
  --brand-border: #B7DEC6;
  --alw-bg: #E8F1FA;
  --alw-ink: #1E40AF;
  --alw-border: #BFDBFE;
  --warn-bg: #FEF3C7;
  --warn-ink: #92400E;
  --warn-border: #F59E0B;
  --danger-bg: #FEE2E2;
  --danger-ink: #991B1B;
  --danger-border: #DC2626;
  --font-serif: Georgia, "Iowan Old Style", "Palatino Linotype", Palatino, serif;
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --radius-sm: 4px;
  --radius-md: 8px;
  --max-width: 1120px;
}

*, *::before, *::after {
  box-sizing: border-box;
}

html {
  font-size: 16px;
  -webkit-font-smoothing: antialiased;
}

body {
  margin: 0;
  background: var(--bg-paper);
  color: var(--ink-primary);
  font-family: var(--font-sans);
  line-height: 1.6;
}

a {
  color: var(--brand-primary);
  text-decoration-thickness: 1px;
  text-underline-offset: 2px;
}

a:hover {
  color: var(--brand-hover);
}

:focus-visible {
  outline: 2px solid var(--brand-primary);
  outline-offset: 2px;
}

.skip-link {
  position: absolute;
  left: -9999px;
  top: 0;
  background: var(--brand-primary);
  color: #FFFFFF;
  padding: 0.75rem 1rem;
  z-index: 100;
}

.skip-link:focus {
  left: 0.75rem;
  top: 0.75rem;
  border-radius: var(--radius-sm);
}

.container {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0 1.25rem;
}

.tabular {
  font-variant-numeric: tabular-nums;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

/* Header & Navigation */
.site-header {
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-hairline);
}

.header-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 0;
}

.brand {
  text-decoration: none;
  color: var(--ink-primary);
  display: flex;
  flex-direction: column;
}

.brand-title {
  font-family: var(--font-serif);
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.2;
}

.brand-sub {
  font-size: 0.8125rem;
  color: var(--ink-secondary);
}

.site-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.25rem;
  font-size: 0.9375rem;
}

.site-nav a {
  color: var(--ink-secondary);
  text-decoration: none;
  font-weight: 500;
}

.site-nav a:hover {
  color: var(--brand-primary);
  text-decoration: underline;
}

/* Main Layout */
.site-main {
  padding: 2rem 0 3.5rem;
}

h1, h2, h3 {
  font-family: var(--font-serif);
  color: var(--ink-primary);
  letter-spacing: -0.015em;
  margin-top: 0;
}

h1 {
  font-size: clamp(1.75rem, 2.8vw, 2.25rem);
  line-height: 1.2;
  margin-bottom: 0.5rem;
}

h2 {
  font-size: 1.35rem;
  line-height: 1.3;
  margin-bottom: 0.75rem;
}

h3 {
  font-size: 1.0625rem;
  line-height: 1.35;
  margin-bottom: 0.5rem;
}

.lead {
  color: var(--ink-secondary);
  font-size: 1.03125rem;
  max-width: 72ch;
  margin: 0 0 1.25rem;
}

/* Stats Strip */
.stats-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.stat-box {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 0.875rem 1rem;
}

.stat-label {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-muted);
  display: block;
}

.stat-value {
  font-size: clamp(1.125rem, 2.2vw, 1.375rem);
  font-weight: 700;
  color: var(--ink-primary);
  line-height: 1.25;
}

.stats-strip-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-bottom: 0;
}

.stat-note {
  font-size: 0.75rem;
  color: var(--ink-secondary);
  display: block;
  margin-top: 0.15rem;
}

/* Search Form Panel */
.panel {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 1.25rem;
  margin-bottom: 1.5rem;
}

.search-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.875rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field label {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--ink-primary);
}

.field input[type="text"],
.field input[type="search"],
.field input[type="number"],
.field select {
  width: 100%;
  min-height: 42px;
  padding: 0.5rem 0.65rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: #FFFFFF;
  color: var(--ink-primary);
  font-family: inherit;
  font-size: 0.9375rem;
}

.filter-bar-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 1rem;
  padding-top: 1rem;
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
  font-size: 0.9375rem;
  font-weight: 500;
  color: var(--ink-primary);
  cursor: pointer;
}

.checkbox-label input {
  width: 18px;
  height: 18px;
  accent-color: var(--brand-primary);
}

.actions-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
}

.btn-primary {
  background: var(--brand-primary);
  color: #FFFFFF;
  border: 1px solid var(--brand-primary);
  border-radius: var(--radius-sm);
  padding: 0.6rem 1.15rem;
  min-height: 44px;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn-primary:hover {
  background: var(--brand-hover);
  color: #FFFFFF;
}

.btn-secondary {
  background: var(--bg-surface);
  color: var(--ink-primary);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.55rem 0.95rem;
  min-height: 44px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn-secondary:hover {
  background: var(--bg-subtle);
  color: var(--ink-primary);
}

.presets {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.875rem;
  font-size: 0.8125rem;
  color: var(--ink-secondary);
}

.preset-link {
  background: var(--bg-subtle);
  border: 1px solid var(--border-hairline);
  border-radius: 999px;
  padding: 0.25rem 0.7rem;
  color: var(--ink-primary);
  text-decoration: none;
  font-weight: 500;
}

.preset-link:hover {
  border-color: var(--brand-primary);
  color: var(--brand-primary);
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
  padding: 0.18rem 0.55rem;
  border-radius: var(--radius-sm);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  border: 1px solid transparent;
  line-height: 1.3;
}

.badge-licensed {
  background: var(--brand-tint);
  color: var(--brand-primary);
  border-color: var(--brand-border);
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

/* Alert Banner */
.alert-banner {
  border-radius: var(--radius-md);
  padding: 1rem 1.25rem;
  margin-bottom: 1.5rem;
  border: 1px solid var(--danger-border);
  background: var(--danger-bg);
  color: var(--danger-ink);
  font-weight: 600;
}

.alert-banner-warn {
  border-color: var(--warn-border);
  background: var(--warn-bg);
  color: var(--warn-ink);
}

/* Results List */
.results-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.results-meta {
  font-size: 0.9375rem;
  color: var(--ink-secondary);
}

.facility-list {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.facility-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 1.15rem 1.25rem;
}

.facility-card-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.facility-name {
  font-family: var(--font-serif);
  font-size: 1.2rem;
  font-weight: 700;
  margin: 0 0 0.25rem;
}

.facility-name a {
  color: var(--ink-primary);
  text-decoration: none;
}

.facility-name a:hover {
  color: var(--brand-primary);
  text-decoration: underline;
}

.facility-address {
  font-size: 0.9375rem;
  color: var(--ink-secondary);
  margin: 0;
}

.distance-pill {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--brand-primary);
  white-space: nowrap;
}

.card-metrics {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.75rem;
  margin-top: 0.9rem;
  padding-top: 0.85rem;
  border-top: 1px solid var(--border-hairline);
}

.metric-item {
  display: flex;
  flex-direction: column;
}

.metric-k {
  font-size: 0.75rem;
  color: var(--ink-muted);
}

.metric-v {
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--ink-primary);
}

.metric-v-alert {
  color: var(--danger-ink);
}

.card-footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-top: 0.75rem;
  font-size: 0.8125rem;
  color: var(--ink-muted);
}

/* Dossier Two-Column Layout */
.breadcrumb {
  font-size: 0.875rem;
  color: var(--ink-secondary);
  margin-bottom: 1rem;
}

.dossier-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
  gap: 1.5rem;
  align-items: start;
}

.dossier-grid > * {
  min-width: 0;
}

.kv-list {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 0.5rem 1.25rem;
  margin: 0;
  font-size: 0.9375rem;
}

.kv-list dt {
  color: var(--ink-muted);
  font-weight: 500;
}

.kv-list dd {
  margin: 0;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--ink-primary);
  font-weight: 500;
}

.citation-list {
  margin: 0.5rem 0 0;
  padding-left: 1.25rem;
}

.citation-list li {
  margin-bottom: 0.6rem;
  color: var(--ink-primary);
}

.data-table-wrap {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.data-table th,
.data-table td {
  text-align: left;
  padding: 0.6rem 0.75rem;
  border-bottom: 1px solid var(--border-hairline);
}

.data-table th {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-muted);
  background: var(--bg-subtle);
}

.claim-card {
  background: var(--bg-subtle);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  padding: 1.15rem;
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
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.6rem 0.7rem;
  resize: vertical;
}

.claim-form textarea:focus {
  outline: 2px solid var(--brand-primary);
  outline-offset: 1px;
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

.alert-banner-ok {
  background: var(--brand-tint);
  border-color: var(--brand-border);
  color: var(--brand-primary);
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
  margin-bottom: 1.5rem;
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
  font-size: 0.9375rem;
  color: var(--ink-secondary);
  max-width: 66ch;
}

.viz-lens-group {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.viz-lens-btn {
  appearance: none;
  background: var(--bg-subtle);
  color: var(--ink-primary);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.42rem 0.75rem;
  font-size: 0.85rem;
  font-weight: 600;
  font-family: var(--font-sans);
  cursor: pointer;
}

.viz-lens-btn:hover {
  border-color: var(--brand-primary);
  color: var(--brand-primary);
}

.viz-lens-btn.is-active {
  background: var(--brand-primary);
  border-color: var(--brand-primary);
  color: #FFFFFF;
}

.viz-map-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 1.5rem;
  align-items: start;
}

.viz-map-canvas-wrap {
  background: var(--bg-paper);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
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
  stroke: var(--ink-primary);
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
  border: 1px solid rgba(28, 25, 23, 0.18);
  flex-shrink: 0;
}

.viz-map-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.viz-readout-card {
  background: var(--bg-paper);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 1.15rem;
}

.viz-readout-kicker {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ink-muted);
  font-weight: 600;
  margin-bottom: 0.25rem;
}

.viz-readout-title {
  font-size: 1.25rem;
  margin-bottom: 0.85rem;
}

.viz-readout-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin: 0 0 0.9rem;
}

.viz-readout-grid dt {
  font-size: 0.75rem;
  color: var(--ink-muted);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.viz-readout-grid dd {
  margin: 0.1rem 0 0;
  font-size: 1.0625rem;
  font-weight: 700;
  color: var(--ink-primary);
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
  background: var(--bg-subtle);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 0.85rem 1rem;
}

.viz-quick-label {
  display: block;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-muted);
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
  color: var(--ink-primary);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.3rem 0.65rem;
  font-size: 0.8125rem;
  font-weight: 500;
  font-family: var(--font-sans);
  cursor: pointer;
}

.viz-chip-btn:hover {
  border-color: var(--brand-primary);
  color: var(--brand-primary);
}

.viz-figure {
  margin: 0;
}

.viz-svg-full {
  display: block;
  width: 100%;
  height: auto;
}

.svg-row-label {
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 600;
  fill: #1C1917;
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
  fill: #0F5132;
}

.svg-cite-title {
  font-family: var(--font-sans);
  font-size: 11.5px;
  fill: #57534E;
}

.svg-cite-val {
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 600;
  fill: #1C1917;
}

.svg-axis-note {
  font-family: var(--font-sans);
  font-size: 11px;
  fill: #78716C;
}

.svg-axis-year {
  font-family: var(--font-mono);
  font-size: 11.5px;
  fill: #57534E;
}

.svg-standing-label {
  font-family: var(--font-sans);
  font-size: 11.5px;
  font-weight: 600;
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
  background: var(--bg-paper);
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
  width: 2px;
  height: 12px;
  background: var(--brand-primary);
  margin: 0 3px;
  flex-shrink: 0;
}

/* Batch 3: On-Demand Neighborhood Map & Compare Matrix */
.viz-map-toggle-panel {
  margin-bottom: 1.25rem;
  padding: 0.9rem 1.15rem;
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
  background: var(--bg-paper);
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
  font-weight: 600;
}

.compare-btn {
  appearance: none;
  background: var(--bg-subtle);
  color: var(--ink-primary);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.25rem 0.6rem;
  font-size: 0.8125rem;
  font-weight: 600;
  font-family: var(--font-sans);
  cursor: pointer;
}

.compare-btn:hover {
  border-color: var(--brand-primary);
  color: var(--brand-primary);
}

.compare-btn.is-selected {
  background: var(--brand-tint);
  border-color: var(--brand-primary);
  color: var(--brand-primary);
}

.compare-tray {
  position: sticky;
  bottom: 0;
  z-index: 90;
  background: var(--bg-surface);
  border-top: 2px solid var(--brand-primary);
  padding: 0.75rem 0;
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
  background: var(--bg-subtle);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 0.2rem 0.5rem;
  font-size: 0.8125rem;
}

.compare-tray-x {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--ink-secondary);
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
  padding: 0 0.1rem;
}

.compare-tray-x:hover {
  color: var(--danger-ink);
}

.compare-tray-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.compare-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
  align-items: flex-end;
}

.compare-table th[scope="row"] {
  background: var(--bg-paper);
  color: var(--ink-secondary);
  font-size: 0.825rem;
  font-weight: 600;
  text-transform: none;
  letter-spacing: 0;
  white-space: nowrap;
}

.compare-clean-cell {
  color: var(--brand-primary);
  font-weight: 700;
}

.compare-remove-link {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--ink-muted);
}

.viz-tier-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.85rem;
  margin-top: 0.85rem;
}

.viz-tier-card {
  background: var(--bg-paper);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 0.9rem 1rem;
}

.viz-tier-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.9rem;
  color: var(--ink-primary);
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
  text-transform: uppercase;
  letter-spacing: 0.03em;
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
  font-weight: 600;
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

/* Footer */
.site-footer {
  border-top: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  padding: 1.75rem 0;
  font-size: 0.875rem;
  color: var(--ink-secondary);
}

.footer-inner {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
}

/* Responsive */
@media (max-width: 900px) {
  .search-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .stats-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .dossier-grid {
    grid-template-columns: 1fr;
  }
  .viz-map-layout {
    grid-template-columns: 1fr;
  }
  .viz-tier-cards {
    grid-template-columns: 1fr;
  }
  .card-metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .search-grid {
    grid-template-columns: 1fr;
  }
  .claim-grid {
    grid-template-columns: 1fr;
  }
  .stats-strip-2 {
    grid-template-columns: 1fr;
  }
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
`;
