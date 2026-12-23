import type { FacilitySearchHit, ResolvedSearchCenter } from "@rcfe/db";
import { raw } from "hono/html";

export interface MapPointPayload {
  id: string;
  name: string;
  lat: number;
  lng: number;
  status: string;
  alw: boolean;
  capacity: number | null;
  typeA: number;
  typeB: number;
  city: string;
  address: string;
  distanceMiles: number | null;
}

function buildNeighborhoodMapScript(panelId: string): string {
  const safeId = JSON.stringify(panelId);
  return `(function(){
  var panel = document.getElementById(${safeId});
  if (!panel) return;
  var toggleBtn = panel.querySelector('[data-map-toggle]');
  var bodyEl = panel.querySelector('[data-map-body]');
  var canvasEl = panel.querySelector('[data-map-canvas]');
  var dataScript = panel.querySelector('[data-rcfe-map-data]');
  if (!toggleBtn || !bodyEl || !canvasEl || !dataScript) return;

  var payload;
  try { payload = JSON.parse(dataScript.textContent || '{}'); } catch (e) { return; }
  var points = Array.isArray(payload.points) ? payload.points : [];
  if (points.length === 0) return;

  var initialized = false;

  function markerStyle(p) {
    var fill = '#116638';
    if (p.status === 'Probation' || p.status === 'Closed') fill = '#9E1B1B';
    else if (p.typeA > 0) fill = '#D97706';
    var stroke = p.alw ? '#046B99' : '#FFFFFF';
    var strokeWidth = p.alw ? 3 : 2;
    return { fill: fill, stroke: stroke, strokeWidth: strokeWidth };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] || ch;
    });
  }

  function renderSvgFallback() {
    var minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    points.forEach(function(p) {
      if (p.lat < minLat) minLat = p.lat;
      if (p.lat > maxLat) maxLat = p.lat;
      if (p.lng < minLng) minLng = p.lng;
      if (p.lng > maxLng) maxLng = p.lng;
    });
    var spanLat = Math.max(maxLat - minLat, 0.01);
    var spanLng = Math.max(maxLng - minLng, 0.01);
    var w = 680, h = 320, pad = 34;
    var circles = points.map(function(p) {
      var x = pad + ((p.lng - minLng) / spanLng) * (w - pad * 2);
      var y = h - pad - ((p.lat - minLat) / spanLat) * (h - pad * 2);
      var st = markerStyle(p);
      return '<a href="/facility/' + esc(p.id) + '" aria-label="' + esc(p.name) + ' (' + p.typeA + ' Type A)">'
        + '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7" fill="' + st.fill + '" stroke="' + st.stroke + '" stroke-width="' + st.strokeWidth + '">'
        + '<title>' + esc(p.name) + ' — ' + (p.capacity ? p.capacity + ' beds, ' : '') + p.typeA + ' Type A, ' + p.typeB + ' Type B' + (p.alw ? ', Medi-Cal ALW' : '') + '</title>'
        + '</circle></a>';
    }).join('');
    canvasEl.innerHTML = '<div class="viz-map-fallback"><svg viewBox="0 0 ' + w + ' ' + h + '" class="viz-svg-full" role="img" aria-label="Coordinate plot of ' + points.length + ' geocoded facilities">'
      + '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="#F6FAFC" />'
      + circles
      + '</svg><p class="viz-card-note" style="margin:0.5rem 0 0;">Showing offline coordinate plot for ' + points.length + ' geocoded homes (click any pin to open its dossier).</p></div>';
  }

  function initLeafletMap() {
    var L = window.L;
    if (!L) { renderSvgFallback(); return; }
    canvasEl.innerHTML = '';
    var map = L.map(canvasEl, { scrollWheelZoom: false });
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 18
    }).addTo(map);

    var latLngs = [];
    if (payload.center && typeof payload.center.lat === 'number' && typeof payload.center.lng === 'number') {
      if (payload.radiusMiles) {
        L.circle([payload.center.lat, payload.center.lng], {
          radius: payload.radiusMiles * 1609.344,
          color: '#046B99',
          weight: 1.5,
          dashArray: '5 5',
          fillColor: '#046B99',
          fillOpacity: 0.06
        }).addTo(map);
      }
    }

    points.forEach(function(p) {
      var st = markerStyle(p);
      latLngs.push([p.lat, p.lng]);
      var marker = L.circleMarker([p.lat, p.lng], {
        radius: p.alw ? 8 : 7,
        fillColor: st.fill,
        color: st.stroke,
        weight: st.strokeWidth,
        opacity: 1,
        fillOpacity: 0.92
      }).addTo(map);

      var popupHtml = '<div class="map-popup">'
        + '<strong><a href="/facility/' + esc(p.id) + '">' + esc(p.name) + '</a></strong>'
        + '<div class="map-popup-meta">' + esc(p.address || p.city) + '</div>'
        + '<div class="map-popup-stats">'
        + (p.capacity !== null ? esc(p.capacity) + ' beds · ' : '')
        + 'Type A: <strong>' + esc(p.typeA) + '</strong> · Type B: ' + esc(p.typeB)
        + (p.alw ? ' · <span style="color:#046B99;font-weight:700;">Medi-Cal ALW</span>' : '')
        + (p.distanceMiles !== null ? ' · ' + esc(p.distanceMiles.toFixed(1)) + ' mi' : '')
        + '</div>'
        + '<div class="map-popup-links">'
        + '<a href="/facility/' + esc(p.id) + '">Full dossier &rarr;</a>'
        + '<a href="/compare?ids=' + esc(p.id) + '">Compare</a>'
        + '</div></div>';
      marker.bindPopup(popupHtml);
    });

    if (latLngs.length === 1) {
      map.setView(latLngs[0], 13);
    } else if (latLngs.length > 1) {
      map.fitBounds(L.latLngBounds(latLngs), { padding: [28, 28], maxZoom: 14 });
    }
    setTimeout(function() { map.invalidateSize(); }, 80);
  }

  function loadAndInit() {
    if (initialized) return;
    initialized = true;
    canvasEl.innerHTML = '<p class="viz-card-note" style="padding:1rem;">Loading neighborhood map…</p>';
    if (window.L) { initLeafletMap(); return; }

    if (!document.getElementById('rcfe-leaflet-css')) {
      var link = document.createElement('link');
      link.id = 'rcfe-leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
      link.crossOrigin = 'anonymous';
      document.head.appendChild(link);
    }
    var script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
    script.crossOrigin = 'anonymous';
    script.onload = initLeafletMap;
    script.onerror = renderSvgFallback;
    document.head.appendChild(script);
  }

  toggleBtn.addEventListener('click', function() {
    var expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    var next = !expanded;
    toggleBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
    toggleBtn.textContent = next ? 'Hide Neighborhood Map' : 'Show Neighborhood Map';
    bodyEl.hidden = !next;
    if (next) loadAndInit();
  });
})();`;
}

export function NeighborhoodMapPanel(props: {
  hits: ReadonlyArray<FacilitySearchHit>;
  searchCenter?: ResolvedSearchCenter | null;
  radiusMiles?: number;
  id?: string;
  label?: string;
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
      typeA: f.compliance_summary_reported.type_a_citations,
      typeB: f.compliance_summary_reported.type_b_citations,
      city: f.location.city ?? "",
      address: [f.location.address, f.location.city].filter(Boolean).join(", "),
      distanceMiles: hit.distanceMiles,
    });
  }

  if (points.length === 0) return null;

  const panelId = props.id ?? "neighborhood-map-panel";
  const payload = {
    points,
    center: props.searchCenter
      ? { lat: props.searchCenter.lat, lng: props.searchCenter.lng, label: props.searchCenter.label }
      : null,
    radiusMiles: props.radiusMiles ?? null,
  };

  return (
    <section class="panel viz-map-toggle-panel" id={panelId} aria-label="Neighborhood facility map">
      <div class="viz-map-toggle-bar">
        <div>
          <strong>{props.label ?? "Neighborhood Map View"}</strong>
          <span class="viz-map-toggle-meta tabular">
            {points.length} of {props.hits.length} displayed facilities have verified PostGIS coordinates
          </span>
        </div>
        <button
          type="button"
          class="btn-secondary"
          data-map-toggle
          aria-expanded="false"
          aria-controls={`${panelId}-body`}
        >
          Show Neighborhood Map
        </button>
      </div>

      <div id={`${panelId}-body`} class="viz-map-body" data-map-body hidden>
        <div class="viz-leaflet-canvas" data-map-canvas></div>
        <div class="viz-legend tabular" aria-label="Map pin legend">
          <span class="viz-legend-item">
            <span class="viz-dot-swatch" style="background:#0F5132"></span>
            Licensed (0 Type A)
          </span>
          <span class="viz-legend-item">
            <span class="viz-dot-swatch" style="background:#D97706"></span>
            Licensed (1+ Type A)
          </span>
          <span class="viz-legend-item">
            <span class="viz-ring-swatch" style="border-color:#1E40AF;background:#0F5132"></span>
            Medi-Cal ALW (blue ring)
          </span>
          <span class="viz-legend-item">
            <span class="viz-dot-swatch" style="background:#991B1B"></span>
            Probation / Closed
          </span>
        </div>
      </div>

      {raw(
        `<script type="application/json" data-rcfe-map-data>${JSON.stringify(payload).replace(/</g, "\\u003c")}</script>`,
      )}
      {raw(`<script>${buildNeighborhoodMapScript(panelId)}</script>`)}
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

  syncUi();
})();`;
}
