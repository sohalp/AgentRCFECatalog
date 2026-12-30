import type { FacilitySearchHit, MapPointRecord, ResolvedSearchCenter } from "@rcfe/db";
import type { CanonicalFacility } from "@rcfe/shared";
import { raw } from "hono/html";

export interface MapPointPayload {
  id: string;
  name: string;
  lat: number;
  lng: number;
  status: string;
  alw: boolean;
  capacity: number | null;
  facilityType?: string;
  typeA: number;
  typeB: number;
  city: string;
  county?: string;
  address: string;
  phone?: string;
  distanceMiles: number | null;
  isPrimary?: boolean;
}

export function NeighborhoodMapPanel(props: {
  hits: ReadonlyArray<FacilitySearchHit>;
  searchCenter?: ResolvedSearchCenter | null;
  radiusMiles?: number;
  id?: string;
  label?: string;
  autoExpand?: boolean;
  exploreMapHref?: string;
}) {
  const points: MapPointPayload[] = [];
  for (const hit of props.hits) {
    const f = hit.facility;
    if (f.location.lat === null || f.location.lng === null) continue;
    points.push({
      id: f.cdss_facility_number,
      name: f.name,
      lat: f.location.lat,
      lng: f.location.lng,
      status: f.license_status,
      alw: f.accepts_alw_medi_cal,
      capacity: f.capacity,
      facilityType: f.facility_type,
      typeA: f.compliance_summary_reported.type_a_citations,
      typeB: f.compliance_summary_reported.type_b_citations,
      city: f.location.city ?? "",
      county: f.location.county ?? "",
      address: [f.location.address, f.location.city].filter(Boolean).join(", "),
      phone: f.phone ?? "",
      distanceMiles: hit.distanceMiles,
    });
  }

  if (points.length === 0) return null;

  const panelId = props.id ?? "neighborhood-map-panel";
  const autoExpand = Boolean(props.autoExpand);
  const payload = {
    points,
    center: props.searchCenter
      ? { lat: props.searchCenter.lat, lng: props.searchCenter.lng, label: props.searchCenter.label }
      : null,
    radiusMiles: props.radiusMiles ?? null,
  };

  return (
    <section
      class="panel viz-map-toggle-panel"
      id={panelId}
      data-rcfe-map="embedded"
      data-map-autoload={autoExpand ? "true" : "false"}
      aria-label="Neighborhood facility map"
    >
      <div class="viz-map-toggle-bar">
        <div>
          <strong>{props.label ?? "Neighborhood Map View"}</strong>
          <span class="viz-map-toggle-meta tabular">
            {points.length} of {props.hits.length} displayed facilities have verified PostGIS coordinates
          </span>
        </div>
        <div class="viz-map-bar-actions">
          {props.exploreMapHref ? (
            <a class="viz-chip-btn map-open-full-link" href={props.exploreMapHref}>
              Open Full Map &rarr;
            </a>
          ) : null}
          <button
            type="button"
            class="btn-secondary"
            data-map-toggle
            aria-expanded={autoExpand ? "true" : "false"}
            aria-controls={`${panelId}-body`}
          >
            {autoExpand ? "Hide Map" : "Show Neighborhood Map"}
          </button>
        </div>
      </div>

      <div id={`${panelId}-body`} class="viz-map-body" data-map-body hidden={!autoExpand}>
        <div class="map-embed-toolbar">
          <div class="map-style-switch" role="group" aria-label="Basemap style">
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
          <button type="button" class="viz-chip-btn" data-map-fit>
            Fit Pins
          </button>
        </div>

        <div class="viz-leaflet-canvas" data-map-canvas></div>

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
            Medi-Cal ALW (blue ring)
          </span>
          <span class="viz-legend-item">
            <span class="viz-dot-swatch" style="background:#9E1B1B"></span>
            Probation / Closed
          </span>
        </div>
      </div>

      {raw(
        `<script type="application/json" data-rcfe-map-data>${JSON.stringify(payload).replace(/</g, "\\u003c")}</script>`,
      )}
      <script src="/assets/map.js?v=1" defer></script>
    </section>
  );
}

export function FacilityLocationMap(props: {
  facility: CanonicalFacility;
  nearbyPeers?: ReadonlyArray<MapPointRecord>;
}) {
  const f = props.facility;
  if (f.location.lat === null || f.location.lng === null) return null;

  const fullAddress = [f.location.address, f.location.city, f.location.state, f.location.zip]
    .filter(Boolean)
    .join(", ");
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    fullAddress || `${f.location.lat},${f.location.lng}`,
  )}`;
  const exploreUrl = `/map?lat=${f.location.lat.toFixed(5)}&lng=${f.location.lng.toFixed(5)}&zoom=13&focus=${encodeURIComponent(f.cdss_facility_number)}`;

  const points: MapPointPayload[] = [
    {
      id: f.cdss_facility_number,
      name: f.name,
      lat: f.location.lat,
      lng: f.location.lng,
      status: f.license_status,
      alw: f.accepts_alw_medi_cal,
      capacity: f.capacity,
      facilityType: f.facility_type,
      typeA: f.compliance_summary_reported.type_a_citations,
      typeB: f.compliance_summary_reported.type_b_citations,
      city: f.location.city ?? "",
      county: f.location.county ?? "",
      address: [f.location.address, f.location.city].filter(Boolean).join(", "),
      phone: f.phone ?? "",
      distanceMiles: null,
      isPrimary: true,
    },
    ...(props.nearbyPeers ?? []).map((peer) => ({
      id: peer.id,
      name: peer.name,
      lat: peer.lat,
      lng: peer.lng,
      status: peer.licenseStatus,
      alw: peer.alw,
      capacity: peer.capacity,
      facilityType: peer.facilityType,
      typeA: peer.typeA,
      typeB: peer.typeB,
      city: peer.city ?? "",
      county: peer.county ?? "",
      address: [peer.address, peer.city].filter(Boolean).join(", "),
      phone: peer.phone ?? "",
      distanceMiles: peer.distanceMiles ?? null,
      isPrimary: false,
    })),
  ];

  const payload = {
    points,
    center: { lat: f.location.lat, lng: f.location.lng, label: f.name },
    radiusMiles: null,
  };
  const nearbyCount = props.nearbyPeers?.length ?? 0;

  return (
    <section
      class="panel facility-mini-map"
      id="facility-location-map"
      data-rcfe-map="facility"
      data-map-autoload="true"
      aria-labelledby="facility-map-heading"
    >
      <div class="facility-mini-map-head">
        <div>
          <h2 id="facility-map-heading">Neighborhood Location</h2>
          <p class="facility-mini-map-sub tabular">
            {nearbyCount > 0
              ? `Shown with ${nearbyCount} nearest licensed home${nearbyCount === 1 ? "" : "s"} within 5 miles`
              : "Verified PostGIS street coordinates"}
          </p>
        </div>
        <div class="map-style-switch" role="group" aria-label="Basemap style">
          <button
            type="button"
            class="map-style-btn is-active"
            data-map-basemap="light"
            aria-pressed="true"
          >
            Light
          </button>
          <button
            type="button"
            class="map-style-btn"
            data-map-basemap="streets"
            aria-pressed="false"
          >
            Streets
          </button>
        </div>
      </div>

      <div class="facility-mini-map-canvas" data-map-canvas></div>

      <div class="viz-legend tabular" style="justify-content:flex-start;margin-top:0.65rem;" aria-label="Facility map legend">
        <span class="viz-legend-item">
          <span class="viz-dot-swatch" style="background:#046B99"></span>
          This Facility
        </span>
        {nearbyCount > 0 ? (
          <>
            <span class="viz-legend-item">
              <span class="viz-dot-swatch" style="background:#116638"></span>
              Nearby (0 Type A)
            </span>
            <span class="viz-legend-item">
              <span class="viz-dot-swatch" style="background:#D97706"></span>
              Nearby (1+ Type A)
            </span>
          </>
        ) : null}
      </div>

      <div class="facility-mini-map-actions">
        <a class="btn-secondary" href={exploreUrl}>
          Explore Nearby on Map &rarr;
        </a>
        <a class="btn-secondary" href={directionsUrl} target="_blank" rel="noopener noreferrer">
          Directions
        </a>
      </div>

      {raw(
        `<script type="application/json" data-rcfe-map-data>${JSON.stringify(payload).replace(/</g, "\\u003c")}</script>`,
      )}
      <script src="/assets/map.js?v=1" defer></script>
    </section>
  );
}

export function buildCompareTrayScript(): string {
  return `(function(){
  var STORAGE_KEY = 'rcfe_compare_v1';
  var MAX_ITEMS = 5;

  function readList() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function(x) { return x && typeof x.id === 'string'; }).slice(0, MAX_ITEMS);
    } catch (e) {
      return [];
    }
  }

  function writeList(items) {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS))); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('rcfe:compare-updated')); } catch (e) {}
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] || ch;
    });
  }

  var tray = document.getElementById('rcfe-compare-tray');

  function syncUi() {
    var list = readList();
    var idSet = {};
    list.forEach(function(item) { idSet[item.id] = true; });

    document.querySelectorAll('[data-compare-toggle]').forEach(function(btn) {
      var id = btn.getAttribute('data-facility-id') || '';
      var active = Boolean(idSet[id]);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) {
        btn.classList.add('is-selected');
        btn.textContent = 'In Compare';
      } else {
        btn.classList.remove('is-selected');
        btn.textContent = '+ Compare';
      }
    });

    if (!tray) return;
    if (list.length === 0) {
      tray.hidden = true;
      tray.innerHTML = '';
      return;
    }

    var idsParam = list.map(function(i) { return encodeURIComponent(i.id); }).join(',');
    var chips = list.map(function(i) {
      var label = i.name.length > 24 ? i.name.slice(0, 23) + '…' : i.name;
      return '<span class="compare-tray-chip">'
        + '<span>' + esc(label) + '</span>'
        + '<button type="button" class="compare-tray-x" data-remove-compare="' + esc(i.id) + '" aria-label="Remove ' + esc(i.name) + ' from comparison">&times;</button>'
        + '</span>';
    }).join('');

    tray.hidden = false;
    tray.innerHTML = '<div class="container compare-tray-inner">'
      + '<div class="compare-tray-list"><strong class="tabular">Compare (' + list.length + '/5):</strong>' + chips + '</div>'
      + '<div class="compare-tray-actions">'
      + '<button type="button" class="btn-secondary" data-clear-compare>Clear</button>'
      + '<a class="btn-primary" href="/compare?ids=' + idsParam + '">Compare Side-by-Side &rarr;</a>'
      + '</div></div>';

    tray.querySelectorAll('[data-remove-compare]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var rem = btn.getAttribute('data-remove-compare');
        writeList(readList().filter(function(i) { return i.id !== rem; }));
        syncUi();
      });
    });

    var clearBtn = tray.querySelector('[data-clear-compare]');
    if (clearBtn) {
      clearBtn.addEventListener('click', function() {
        writeList([]);
        syncUi();
      });
    }
  }

  document.addEventListener('click', function(evt) {
    var target = evt.target && evt.target.closest ? evt.target.closest('[data-compare-toggle]') : null;
    if (!target) return;
    var id = target.getAttribute('data-facility-id') || '';
    var name = target.getAttribute('data-facility-name') || id;
    if (!id) return;
    var list = readList();
    var exists = list.some(function(i) { return i.id === id; });
    if (exists) {
      list = list.filter(function(i) { return i.id !== id; });
    } else {
      if (list.length >= MAX_ITEMS) list.shift();
      list.push({ id: id, name: name });
    }
    writeList(list);
    syncUi();
  });

  window.addEventListener('rcfe:compare-updated', syncUi);
  syncUi();
})();`;
}
