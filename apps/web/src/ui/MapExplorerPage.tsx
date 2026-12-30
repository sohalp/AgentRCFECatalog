import type { CountyCatalogSummary } from "@rcfe/db";

export function MapExplorerPage(props: { summary: CountyCatalogSummary }) {
  const t = props.summary.totals;

  return (
    <div
      class="map-explorer-shell"
      data-rcfe-map="explorer"
      data-active-mobile-view="map"
    >
      <section class="map-explorer-header" aria-label="Interactive California RCFE Map Controls">
        <div class="container map-explorer-header-inner">
          <div class="map-explorer-title-row">
            <div>
              <h1>California Senior Care Interactive Map</h1>
              <p class="map-explorer-lead">
                Explore {t.licensed.toLocaleString("en-US")} actively licensed RCFEs (
                {t.geocoded.toLocaleString("en-US")} geocoded) across California with live CDSS citation filters and
                DHCS Medi-Cal ALW overlays.
              </p>
            </div>
            <div class="map-style-switch" role="group" aria-label="Map style">
              <button
                type="button"
                class="map-style-btn is-active"
                data-map-basemap="light"
                aria-pressed="true"
              >
                Civic Light
              </button>
              <button
                type="button"
                class="map-style-btn"
                data-map-basemap="streets"
                aria-pressed="false"
              >
                Streets &amp; Parks
              </button>
            </div>
          </div>

          <div class="map-filter-bar" role="search" aria-label="Filter facilities on map">
            <div class="map-filter-search">
              <label class="sr-only" for="map-search-input">
                Search by city, ZIP, county, facility name, or CDSS license number
              </label>
              <input
                id="map-search-input"
                type="search"
                placeholder="Search city, ZIP, county, facility name, or CDSS #…"
                data-explorer-search
              />
            </div>

            <div class="map-filter-select-wrap">
              <label class="sr-only" for="map-size-select">
                Bed capacity
              </label>
              <select id="map-size-select" data-explorer-size aria-label="Bed capacity">
                <option value="all">Any Size</option>
                <option value="small">Small Homes (1–6 Beds)</option>
                <option value="mid">Mid-Size (7–49 Beds)</option>
                <option value="large">Large Communities (50+ Beds)</option>
              </select>
            </div>

            <div class="map-filter-select-wrap">
              <label class="sr-only" for="map-status-select">
                License status
              </label>
              <select id="map-status-select" data-explorer-status aria-label="License status">
                <option value="Licensed">Licensed Only</option>
                <option value="Active">Licensed + Probation</option>
                <option value="Probation">On Probation Watchlist</option>
                <option value="ALL">All Statuses (incl. Closed &amp; Pending)</option>
              </select>
            </div>

            <button
              type="button"
              class="map-pill-toggle"
              data-explorer-zero-a
              aria-pressed="false"
            >
              0 Type A Only
            </button>

            <button
              type="button"
              class="map-pill-toggle"
              data-explorer-alw
              aria-pressed="false"
            >
              Medi-Cal ALW
            </button>

            <button type="button" class="btn-secondary map-reset-btn" data-explorer-reset>
              Reset
            </button>
          </div>

          <div class="map-metro-strip" aria-label="Jump to California region">
            <span class="map-metro-label">Jump to region:</span>
            <button type="button" class="viz-chip-btn" data-metro-jump="california">
              All California
            </button>
            <button type="button" class="viz-chip-btn" data-metro-jump="sacramento">
              Sacramento / Placer
            </button>
            <button type="button" class="viz-chip-btn" data-metro-jump="bayarea">
              SF Bay Area
            </button>
            <button type="button" class="viz-chip-btn" data-metro-jump="losangeles">
              Los Angeles
            </button>
            <button type="button" class="viz-chip-btn" data-metro-jump="orange">
              Orange County
            </button>
            <button type="button" class="viz-chip-btn" data-metro-jump="sandiego">
              San Diego
            </button>
            <button type="button" class="viz-chip-btn" data-metro-jump="centralvalley">
              Central Valley
            </button>
          </div>

          <div class="map-mobile-tabs" role="group" aria-label="Switch between map and list">
            <button
              type="button"
              class="map-style-btn is-active"
              data-mobile-view="map"
              aria-pressed="true"
            >
              Map View
            </button>
            <button
              type="button"
              class="map-style-btn"
              data-mobile-view="list"
              aria-pressed="false"
            >
              List View
            </button>
          </div>
        </div>
      </section>

      <div class="map-split-layout">
        <aside class="map-sidebar" aria-label="Facilities visible in current map area">
          <div class="map-sidebar-toolbar">
            <div class="map-sidebar-count tabular" data-explorer-count aria-live="polite">
              Loading California facilities…
            </div>
            <div class="map-sidebar-sort">
              <label class="sr-only" for="map-sort-select">
                Sort visible facilities
              </label>
              <select id="map-sort-select" data-explorer-sort aria-label="Sort visible facilities">
                <option value="cleanest">Cleanest Record</option>
                <option value="beds_asc">Smallest First</option>
                <option value="beds_desc">Largest First</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </div>
          </div>

          <div class="map-sidebar-list" data-explorer-list>
            <noscript>
              <div class="map-empty-state">
                <p>
                  <strong>JavaScript is disabled.</strong> Browse the full server-rendered directory by{" "}
                  <a href="/counties">California County</a>, <a href="/cities">City</a>, or{" "}
                  <a href="/">Search Directory</a>.
                </p>
              </div>
            </noscript>
          </div>
        </aside>

        <section class="map-stage" aria-label="Interactive California vector map">
          <div class="map-explorer-canvas" data-explorer-canvas></div>

          <div class="map-floating-bar">
            <div class="viz-legend tabular" aria-label="Map pin legend">
              <span class="viz-legend-item">
                <span class="viz-dot-swatch" style="background:#116638"></span>
                Licensed (0 Type A)
              </span>
              <span class="viz-legend-item">
                <span class="viz-dot-swatch" style="background:#D97706"></span>
                Licensed (1+ Type A)
              </span>
              <span class="viz-legend-item">
                <span class="viz-ring-swatch" style="border-color:#046B99;background:#116638"></span>
                Medi-Cal ALW
              </span>
              <span class="viz-legend-item">
                <span class="viz-dot-swatch" style="background:#9E1B1B"></span>
                Probation / Closed
              </span>
            </div>
            <button type="button" class="viz-chip-btn" data-map-fit>
              Fit Results
            </button>
          </div>

          <div class="map-mobile-sheet" data-mobile-sheet hidden></div>
        </section>
      </div>

      <script src="/assets/map.js?v=1" defer></script>
    </div>
  );
}
