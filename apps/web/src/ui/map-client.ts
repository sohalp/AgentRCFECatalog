/**
 * Shared client-side interactive vector map engine served at /assets/map.js.
 *
 * Tier 1 (Primary): MapLibre GL JS 5.24.2 (WebGL vector tiles + 60fps Supercluster)
 *                   with OpenFreeMap zero-API-key Positron & Liberty styles.
 * Tier 2 (Fallback): Leaflet 1.9.4 with keyless Esri World Light Gray Canvas / OSM tiles
 *                    when WebGL is unavailable or OpenFreeMap fails to load.
 * Tier 3 (Offline): Accessible inline SVG coordinate plot.
 */

export const MAPLIBRE_VERSION = "5.24.2";
export const MAPLIBRE_JS_URL = `https://cdn.jsdelivr.net/npm/maplibre-gl@${MAPLIBRE_VERSION}/dist/maplibre-gl.js`;
export const MAPLIBRE_JS_SRI = "sha256-6ZgdNFWrBbxJPxG37BYUjURFM1ci3B9I7/uKvM+Jbbk=";
export const MAPLIBRE_CSS_URL = `https://cdn.jsdelivr.net/npm/maplibre-gl@${MAPLIBRE_VERSION}/dist/maplibre-gl.css`;
export const MAPLIBRE_CSS_SRI = "sha256-qx5w1Z7EBGW65+cDDaLzzPKBM/1QLmK9WY7vut/XpzI=";

export const OPENFREEMAP_LIGHT_STYLE = "https://tiles.openfreemap.org/styles/positron";
export const OPENFREEMAP_STREETS_STYLE = "https://tiles.openfreemap.org/styles/liberty";

export const LEAFLET_CSS_URL = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
export const LEAFLET_CSS_SRI = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
export const LEAFLET_JS_URL = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
export const LEAFLET_JS_SRI = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";

export const MAP_CLIENT_JS = `(function(){
  'use strict';

  var MAPLIBRE_JS = ${JSON.stringify(MAPLIBRE_JS_URL)};
  var MAPLIBRE_JS_SRI = ${JSON.stringify(MAPLIBRE_JS_SRI)};
  var MAPLIBRE_CSS = ${JSON.stringify(MAPLIBRE_CSS_URL)};
  var MAPLIBRE_CSS_SRI = ${JSON.stringify(MAPLIBRE_CSS_SRI)};
  var STYLE_URLS = {
    light: ${JSON.stringify(OPENFREEMAP_LIGHT_STYLE)},
    streets: ${JSON.stringify(OPENFREEMAP_STREETS_STYLE)}
  };
  var LEAFLET_CSS = ${JSON.stringify(LEAFLET_CSS_URL)};
  var LEAFLET_CSS_SRI = ${JSON.stringify(LEAFLET_CSS_SRI)};
  var LEAFLET_JS = ${JSON.stringify(LEAFLET_JS_URL)};
  var LEAFLET_JS_SRI = ${JSON.stringify(LEAFLET_JS_SRI)};

  var CA_CENTER = [-119.45, 37.15];
  var CA_BOUNDS = [[-124.5, 32.45], [-114.1, 42.05]];
  var METRO_BOUNDS = {
    california: CA_BOUNDS,
    sacramento: [[-121.85, 38.35], [-120.85, 39.05]],
    bayarea: [[-122.65, 37.15], [-121.65, 38.05]],
    losangeles: [[-118.75, 33.65], [-117.75, 34.35]],
    orange: [[-118.15, 33.4], [-117.55, 33.96]],
    sandiego: [[-117.4, 32.55], [-116.85, 33.25]],
    centralvalley: [[-120.5, 36.4], [-118.8, 37.8]]
  };

  var COMPARE_KEY = 'rcfe_compare_v1';
  var mapLibrePromise = null;
  var leafletPromise = null;
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] || ch;
    });
  }

  function hasWebGL() {
    try {
      var canvas = document.createElement('canvas');
      return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  function loadMapLibre() {
    if (window.maplibregl) return Promise.resolve(window.maplibregl);
    if (mapLibrePromise) return mapLibrePromise;
    mapLibrePromise = new Promise(function(resolve, reject) {
      if (!document.getElementById('rcfe-maplibre-css')) {
        var link = document.createElement('link');
        link.id = 'rcfe-maplibre-css';
        link.rel = 'stylesheet';
        link.href = MAPLIBRE_CSS;
        link.integrity = MAPLIBRE_CSS_SRI;
        link.crossOrigin = 'anonymous';
        document.head.appendChild(link);
      }
      var script = document.createElement('script');
      script.src = MAPLIBRE_JS;
      script.integrity = MAPLIBRE_JS_SRI;
      script.crossOrigin = 'anonymous';
      script.onload = function() {
        if (window.maplibregl) resolve(window.maplibregl);
        else reject(new Error('MapLibre unavailable'));
      };
      script.onerror = function() { reject(new Error('Failed to load MapLibre')); };
      document.head.appendChild(script);
    });
    return mapLibrePromise;
  }

  function loadLeafletFallback() {
    if (window.L) return Promise.resolve(window.L);
    if (leafletPromise) return leafletPromise;
    leafletPromise = new Promise(function(resolve, reject) {
      if (!document.getElementById('rcfe-leaflet-css')) {
        var link = document.createElement('link');
        link.id = 'rcfe-leaflet-css';
        link.rel = 'stylesheet';
        link.href = LEAFLET_CSS;
        link.integrity = LEAFLET_CSS_SRI;
        link.crossOrigin = 'anonymous';
        document.head.appendChild(link);
      }
      var script = document.createElement('script');
      script.src = LEAFLET_JS;
      script.integrity = LEAFLET_JS_SRI;
      script.crossOrigin = 'anonymous';
      script.onload = function() {
        if (window.L) resolve(window.L);
        else reject(new Error('Leaflet unavailable'));
      };
      script.onerror = function() { reject(new Error('Failed to load Leaflet')); };
      document.head.appendChild(script);
    });
    return leafletPromise;
  }

  function getCompareSet() {
    try {
      var raw = sessionStorage.getItem(COMPARE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      var set = {};
      if (Array.isArray(list)) {
        list.forEach(function(item) { if (item && item.id) set[item.id] = true; });
      }
      return set;
    } catch (e) {
      return {};
    }
  }

  function markerCategory(p) {
    if (p.status === 'Probation' || p.status === 'Closed') return 'alert';
    if (p.typeA > 0) return 'warn';
    return 'clean';
  }

  function markerColor(p) {
    var cat = markerCategory(p);
    if (cat === 'alert') return '#9E1B1B';
    if (cat === 'warn') return '#D97706';
    return '#116638';
  }

  function markerSizeLabel(p) {
    if (p.facilityType === 'RCFE_SMALL_BOARD_AND_CARE' || (p.capacity !== null && p.capacity <= 6)) {
      return 'Small Home (1–6 Beds)';
    }
    if (p.facilityType === 'RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY') return 'CCRC';
    return 'Assisted Living (7+ Beds)';
  }

  function buildDirectionsUrl(p) {
    var q = p.address ? (p.address + (p.city ? ', ' + p.city : '') + ', CA') : (p.lat + ',' + p.lng);
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  }

  function buildPopupHtml(p, options) {
    var inCompare = Boolean(getCompareSet()[p.id]);
    var statusClass = p.status === 'Licensed'
      ? 'badge badge-licensed'
      : (p.status === 'Probation' || p.status === 'Closed' ? 'badge badge-danger' : 'badge badge-warn');
    var addrText = p.address
      ? (p.city && p.address.toUpperCase().indexOf(p.city.toUpperCase()) === -1 ? p.address + ', ' + p.city : p.address)
      : (p.city || (p.county ? p.county + ' County' : 'California'));
    var typeAClass = p.typeA > 0 ? 'map-popup-val-alert' : 'map-popup-val-good';
    var isPrimary = options && options.isPrimary;

    return '<div class="map-popup">'
      + (isPrimary ? '<div class="map-popup-kicker">Current Facility</div>' : '')
      + '<div class="map-popup-title"><a href="/facility/' + esc(p.id) + '">' + esc(p.name) + '</a></div>'
      + '<div class="map-popup-meta">' + esc(addrText) + (p.phone ? ' · ' + esc(p.phone) : '') + '</div>'
      + '<div class="map-popup-badges">'
      + '<span class="' + statusClass + '">' + esc(p.status) + '</span>'
      + (p.alw ? '<span class="badge badge-alw">Medi-Cal ALW</span>' : '')
      + (p.distanceMiles != null ? '<span class="distance-pill tabular">' + Number(p.distanceMiles).toFixed(1) + ' mi</span>' : '')
      + '</div>'
      + '<dl class="map-popup-grid tabular">'
      + '<div><dt>Capacity</dt><dd>' + (p.capacity != null ? esc(p.capacity) + ' beds' : 'N/A') + '</dd></div>'
      + '<div><dt>Type A</dt><dd class="' + typeAClass + '">' + esc(p.typeA) + '</dd></div>'
      + '<div><dt>Type B</dt><dd>' + esc(p.typeB) + '</dd></div>'
      + '</dl>'
      + '<div class="map-popup-links">'
      + '<a class="map-popup-primary" href="/facility/' + esc(p.id) + '">Full dossier &rarr;</a>'
      + '<button type="button" class="compare-btn' + (inCompare ? ' is-selected' : '') + '" data-compare-toggle data-facility-id="' + esc(p.id) + '" data-facility-name="' + esc(p.name) + '" aria-pressed="' + (inCompare ? 'true' : 'false') + '">' + (inCompare ? 'In Compare' : '+ Compare') + '</button>'
      + '<a href="' + buildDirectionsUrl(p) + '" target="_blank" rel="noopener noreferrer">Directions</a>'
      + '</div></div>';
  }

  function createGeodesicCircleGeoJson(centerLng, centerLat, radiusMiles) {
    var steps = 64;
    var coords = [];
    var km = radiusMiles * 1.609344;
    var distanceX = km / (111.320 * Math.cos(centerLat * Math.PI / 180));
    var distanceY = km / 110.574;
    for (var i = 0; i <= steps; i++) {
      var theta = (i / steps) * (2 * Math.PI);
      coords.push([centerLng + distanceX * Math.cos(theta), centerLat + distanceY * Math.sin(theta)]);
    }
    return {
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: [coords] }
      }]
    };
  }

  function pointsToGeoJson(points) {
    return {
      type: 'FeatureCollection',
      features: points.map(function(p) {
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
          properties: {
            id: p.id,
            name: p.name,
            lat: p.lat,
            lng: p.lng,
            status: p.status,
            alw: p.alw ? 1 : 0,
            capacity: p.capacity == null ? -1 : p.capacity,
            isLarge: (p.capacity != null && p.capacity > 6) || p.facilityType === 'RCFE_ASSISTED_LIVING' || p.facilityType === 'RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY' ? 1 : 0,
            typeA: p.typeA || 0,
            typeB: p.typeB || 0,
            category: markerCategory(p),
            city: p.city || '',
            county: p.county || '',
            address: p.address || '',
            phone: p.phone || '',
            facilityType: p.facilityType || '',
            distanceMiles: p.distanceMiles == null ? -1 : p.distanceMiles,
            isPrimary: p.isPrimary ? 1 : 0
          }
        };
      })
    };
  }

  function featureToPoint(props) {
    return {
      id: props.id,
      name: props.name,
      lat: Number(props.lat),
      lng: Number(props.lng),
      status: props.status,
      alw: Number(props.alw) === 1 || props.alw === true,
      capacity: Number(props.capacity) < 0 ? null : Number(props.capacity),
      typeA: Number(props.typeA || 0),
      typeB: Number(props.typeB || 0),
      city: props.city || '',
      county: props.county || '',
      address: props.address || '',
      phone: props.phone || '',
      facilityType: props.facilityType || '',
      distanceMiles: Number(props.distanceMiles) < 0 ? null : Number(props.distanceMiles),
      isPrimary: Number(props.isPrimary) === 1
    };
  }

  function applyOceansideTint(map, styleKey) {
    if (styleKey !== 'light') return;
    try {
      if (map.getLayer('water')) {
        map.setPaintProperty('water', 'fill-color', '#D6ECF4');
      }
      if (map.getLayer('waterway')) {
        map.setPaintProperty('waterway', 'line-color', '#B8DCEB');
      }
      if (map.getLayer('park')) {
        map.setPaintProperty('park', 'fill-color', '#E8F3EC');
      }
    } catch (e) {
      // Upstream style layer names may evolve; safely ignore tint misses
    }
  }

  function renderSvgFallback(canvasEl, points) {
    var minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    points.forEach(function(p) {
      if (p.lat < minLat) minLat = p.lat;
      if (p.lat > maxLat) maxLat = p.lat;
      if (p.lng < minLng) minLng = p.lng;
      if (p.lng > maxLng) maxLng = p.lng;
    });
    var spanLat = Math.max(maxLat - minLat, 0.01);
    var spanLng = Math.max(maxLng - minLng, 0.01);
    var w = 680, h = 340, pad = 34;
    var sample = points.slice(0, 250);
    var circles = sample.map(function(p) {
      var x = pad + ((p.lng - minLng) / spanLng) * (w - pad * 2);
      var y = h - pad - ((p.lat - minLat) / spanLat) * (h - pad * 2);
      var fill = markerColor(p);
      var stroke = p.alw ? '#046B99' : '#FFFFFF';
      return '<a href="/facility/' + esc(p.id) + '" aria-label="' + esc(p.name) + ' (' + p.typeA + ' Type A)">'
        + '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (p.isPrimary ? '9' : '6.5') + '" fill="' + (p.isPrimary ? '#046B99' : fill) + '" stroke="' + stroke + '" stroke-width="' + (p.alw || p.isPrimary ? '2.5' : '1.5') + '">'
        + '<title>' + esc(p.name) + ' — ' + (p.capacity != null ? p.capacity + ' beds, ' : '') + p.typeA + ' Type A, ' + p.typeB + ' Type B' + (p.alw ? ', Medi-Cal ALW' : '') + '</title>'
        + '</circle></a>';
    }).join('');
    canvasEl.innerHTML = '<div class="viz-map-fallback"><svg viewBox="0 0 ' + w + ' ' + h + '" class="viz-svg-full" role="img" aria-label="Coordinate plot of ' + points.length + ' geocoded facilities">'
      + '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="#F7FCFD" />'
      + circles
      + '</svg><p class="viz-card-note" style="margin:0.5rem 0 0;">Offline coordinate plot for ' + points.length + ' geocoded facilities (click any pin to open its dossier).</p></div>';
  }

  function renderLeafletFallback(canvasEl, points, center, radiusMiles) {
    return loadLeafletFallback().then(function(L) {
      canvasEl.innerHTML = '';
      var map = L.map(canvasEl, { scrollWheelZoom: false });
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 16
      }).addTo(map);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 16
      }).addTo(map);

      var latLngs = [];
      if (center && typeof center.lat === 'number' && typeof center.lng === 'number' && radiusMiles) {
        L.circle([center.lat, center.lng], {
          radius: radiusMiles * 1609.344,
          color: '#046B99',
          weight: 1.5,
          dashArray: '5 5',
          fillColor: '#046B99',
          fillOpacity: 0.06
        }).addTo(map);
      }

      points.slice(0, 500).forEach(function(p) {
        latLngs.push([p.lat, p.lng]);
        var marker = L.circleMarker([p.lat, p.lng], {
          radius: p.isPrimary ? 10 : (p.alw ? 8 : 6.5),
          fillColor: p.isPrimary ? '#046B99' : markerColor(p),
          color: p.alw ? '#046B99' : '#FFFFFF',
          weight: p.alw || p.isPrimary ? 2.5 : 1.75,
          opacity: 1,
          fillOpacity: 0.94
        }).addTo(map);
        marker.bindPopup(buildPopupHtml(p, { isPrimary: p.isPrimary }));
      });

      if (latLngs.length === 1) map.setView(latLngs[0], 14);
      else if (latLngs.length > 1) map.fitBounds(L.latLngBounds(latLngs), { padding: [32, 32], maxZoom: 14 });
      else map.setView([37.15, -119.45], 6);
      setTimeout(function() { map.invalidateSize(); }, 80);
      return map;
    }).catch(function() {
      renderSvgFallback(canvasEl, points);
    });
  }

  function addFacilityLayers(map, sourceId, opts) {
    var clustered = Boolean(opts && opts.cluster);
    if (opts && opts.radiusGeoJson) {
      map.addSource(sourceId + '-radius', { type: 'geojson', data: opts.radiusGeoJson });
      map.addLayer({
        id: sourceId + '-radius-fill',
        type: 'fill',
        source: sourceId + '-radius',
        paint: { 'fill-color': '#046B99', 'fill-opacity': 0.07 }
      });
      map.addLayer({
        id: sourceId + '-radius-line',
        type: 'line',
        source: sourceId + '-radius',
        paint: { 'line-color': '#046B99', 'line-width': 1.75, 'line-dasharray': [4, 3] }
      });
    }

    map.addSource(sourceId, {
      type: 'geojson',
      data: opts.geoJson,
      cluster: clustered,
      clusterMaxZoom: 12,
      clusterRadius: 46
    });

    if (clustered) {
      map.addLayer({
        id: sourceId + '-clusters',
        type: 'circle',
        source: sourceId,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step', ['get', 'point_count'],
            '#4993B5', 15,
            '#046B99', 80,
            '#035376', 250,
            '#023A53'
          ],
          'circle-radius': [
            'step', ['get', 'point_count'],
            17, 15,
            21, 80,
            26, 250,
            31
          ],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#FFFFFF'
        }
      });

      map.addLayer({
        id: sourceId + '-cluster-count',
        type: 'symbol',
        source: sourceId,
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 12
        },
        paint: {
          'text-color': '#FFFFFF'
        }
      });
    }

    var unclusteredFilter = clustered
      ? ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'isPrimary'], 1]]
      : ['!=', ['get', 'isPrimary'], 1];

    // Outer Ocean Blue ring for Medi-Cal ALW homes
    map.addLayer({
      id: sourceId + '-alw-ring',
      type: 'circle',
      source: sourceId,
      filter: ['all', unclusteredFilter, ['==', ['get', 'alw'], 1]],
      paint: {
        'circle-radius': ['case', ['==', ['get', 'isLarge'], 1], 11.5, 9.5],
        'circle-color': 'rgba(4, 107, 153, 0.16)',
        'circle-stroke-width': 2.2,
        'circle-stroke-color': '#046B99'
      }
    });

    // Core compliance circle markers
    map.addLayer({
      id: sourceId + '-points',
      type: 'circle',
      source: sourceId,
      filter: unclusteredFilter,
      paint: {
        'circle-radius': ['case', ['==', ['get', 'isLarge'], 1], 8.2, 6.4],
        'circle-color': [
          'match', ['get', 'category'],
          'alert', '#9E1B1B',
          'warn', '#D97706',
          '#116638'
        ],
        'circle-stroke-width': 2,
        'circle-stroke-color': '#FFFFFF',
        'circle-opacity': 0.95
      }
    });

    // Primary facility anchor pin (for /facility/:id location map)
    map.addLayer({
      id: sourceId + '-primary-halo',
      type: 'circle',
      source: sourceId,
      filter: ['==', ['get', 'isPrimary'], 1],
      paint: {
        'circle-radius': 17,
        'circle-color': 'rgba(4, 107, 153, 0.18)',
        'circle-stroke-width': 1.5,
        'circle-stroke-color': '#046B99'
      }
    });

    map.addLayer({
      id: sourceId + '-primary',
      type: 'circle',
      source: sourceId,
      filter: ['==', ['get', 'isPrimary'], 1],
      paint: {
        'circle-radius': 10,
        'circle-color': '#046B99',
        'circle-stroke-width': 3,
        'circle-stroke-color': '#FFFFFF'
      }
    });

    // Dynamic highlight source (for hover / active selection sync)
    map.addSource(sourceId + '-highlight', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] }
    });
    map.addLayer({
      id: sourceId + '-highlight-ring',
      type: 'circle',
      source: sourceId + '-highlight',
      paint: {
        'circle-radius': 14,
        'circle-color': 'rgba(4, 107, 153, 0.18)',
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#1F2229'
      }
    });
  }

  function fitMapToPoints(map, points, maxZoom, animate) {
    if (!points || points.length === 0) return;
    if (points.length === 1) {
      map.jumpTo({ center: [points[0].lng, points[0].lat], zoom: Math.min(maxZoom || 14, 14.5) });
      return;
    }
    var minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
    points.forEach(function(p) {
      if (p.lng < minLng) minLng = p.lng;
      if (p.lng > maxLng) maxLng = p.lng;
      if (p.lat < minLat) minLat = p.lat;
      if (p.lat > maxLat) maxLat = p.lat;
    });
    map.fitBounds([[minLng, minLat], [maxLng, maxLat]], {
      padding: 44,
      maxZoom: maxZoom || 14,
      duration: (animate && !reducedMotion) ? 500 : 0
    });
  }

  function toggleCompareItem(id, name) {
    try {
      var raw = sessionStorage.getItem(COMPARE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) list = [];
      list = list.filter(function(x) { return x && typeof x.id === 'string'; }).slice(0, 5);
      var exists = list.some(function(i) { return i.id === id; });
      if (exists) {
        list = list.filter(function(i) { return i.id !== id; });
      } else {
        if (list.length >= 5) list.shift();
        list.push({ id: id, name: name || id });
      }
      sessionStorage.setItem(COMPARE_KEY, JSON.stringify(list));
      window.dispatchEvent(new CustomEvent('rcfe:compare-updated'));
      return !exists;
    } catch (e) {
      return false;
    }
  }

  function wirePopupCompareButton(popup) {
    var el = popup && typeof popup.getElement === 'function' ? popup.getElement() : null;
    if (!el) return;
    var btn = el.querySelector('[data-compare-toggle]');
    if (!btn || btn.getAttribute('data-popup-bound') === 'true') return;
    btn.setAttribute('data-popup-bound', 'true');
    btn.addEventListener('click', function(evt) {
      evt.preventDefault();
      evt.stopPropagation();
      var id = btn.getAttribute('data-facility-id') || '';
      var name = btn.getAttribute('data-facility-name') || id;
      if (!id) return;
      var active = toggleCompareItem(id, name);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) {
        btn.classList.add('is-selected');
        btn.textContent = 'In Compare';
      } else {
        btn.classList.remove('is-selected');
        btn.textContent = '+ Compare';
      }
    });
  }

  function attachCommonInteractions(map, sourceId, onSelectPoint) {
    var popup = new window.maplibregl.Popup({
      closeButton: true,
      closeOnClick: true,
      maxWidth: '300px',
      offset: 12
    });

    function showPointPopup(coords, pt) {
      popup
        .setLngLat(coords)
        .setHTML(buildPopupHtml(pt, { isPrimary: pt.isPrimary }))
        .addTo(map);
      wirePopupCompareButton(popup);
    }

    var hoverPopup = new window.maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      className: 'map-hover-tooltip',
      offset: 10
    });

    var clickableLayers = [sourceId + '-points', sourceId + '-primary'];
    clickableLayers.forEach(function(layerId) {
      map.on('mouseenter', layerId, function(e) {
        map.getCanvas().style.cursor = 'pointer';
        var feat = e.features && e.features[0];
        if (!feat) return;
        var pt = featureToPoint(feat.properties);
        var coords = feat.geometry.coordinates.slice();
        hoverPopup
          .setLngLat(coords)
          .setHTML('<strong>' + esc(pt.name) + '</strong><span>' + (pt.capacity != null ? esc(pt.capacity) + ' beds · ' : '') + esc(pt.typeA) + ' Type A' + (pt.alw ? ' · ALW' : '') + '</span>')
          .addTo(map);
      });

      map.on('mouseleave', layerId, function() {
        map.getCanvas().style.cursor = '';
        hoverPopup.remove();
      });

      map.on('click', layerId, function(e) {
        var feat = e.features && e.features[0];
        if (!feat) return;
        hoverPopup.remove();
        var pt = featureToPoint(feat.properties);
        var coords = feat.geometry.coordinates.slice();
        showPointPopup(coords, pt);
        if (typeof onSelectPoint === 'function') onSelectPoint(pt);
      });
    });

    var clusterLayer = sourceId + '-clusters';
    if (map.getLayer(clusterLayer)) {
      map.on('mouseenter', clusterLayer, function() {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', clusterLayer, function() {
        map.getCanvas().style.cursor = '';
      });
      map.on('click', clusterLayer, function(e) {
        var feats = map.queryRenderedFeatures(e.point, { layers: [clusterLayer] });
        if (!feats || !feats.length) return;
        var clusterId = feats[0].properties.cluster_id;
        var src = map.getSource(sourceId);
        if (!src || typeof src.getClusterExpansionZoom !== 'function') return;
        src.getClusterExpansionZoom(clusterId).then(function(zoom) {
          map.easeTo({
            center: feats[0].geometry.coordinates,
            zoom: Math.min(zoom + 0.5, 16),
            duration: reducedMotion ? 0 : 420
          });
        }).catch(function() {});
      });
    }

    return {
      openPopupForPoint: function(pt) {
        hoverPopup.remove();
        showPointPopup([pt.lng, pt.lat], pt);
      },
      closePopup: function() { popup.remove(); }
    };
  }

  /* =========================================================================
   * MODE 1 & 2: Embedded Neighborhood Map & Facility Location Map
   * ========================================================================= */
  function initEmbeddedOrFacilityPanel(panel) {
    var mode = panel.getAttribute('data-rcfe-map');
    var toggleBtn = panel.querySelector('[data-map-toggle]');
    var bodyEl = panel.querySelector('[data-map-body]');
    var canvasEl = panel.querySelector('[data-map-canvas]');
    var dataScript = panel.querySelector('[data-rcfe-map-data]');
    var styleBtns = panel.querySelectorAll('[data-map-basemap]');
    var fitBtn = panel.querySelector('[data-map-fit]');
    if (!canvasEl || !dataScript) return;

    var payload;
    try { payload = JSON.parse(dataScript.textContent || '{}'); } catch (e) { return; }
    var points = Array.isArray(payload.points) ? payload.points : [];
    if (points.length === 0) return;

    var initialized = false;
    var mapInstance = null;
    var activeStyle = 'light';
    var sourceId = 'rcfe-embed';
    var radiusGeoJson = (payload.center && payload.radiusMiles)
      ? createGeodesicCircleGeoJson(payload.center.lng, payload.center.lat, payload.radiusMiles)
      : null;

    function updateBasemapButtons(next) {
      styleBtns.forEach(function(btn) {
        var on = btn.getAttribute('data-map-basemap') === next;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (on) btn.classList.add('is-active');
        else btn.classList.remove('is-active');
      });
    }

    function mountMap() {
      if (initialized) return;
      initialized = true;
      canvasEl.innerHTML = '<div class="map-loading-state">Loading interactive California map…</div>';

      if (!hasWebGL()) {
        renderLeafletFallback(canvasEl, points, payload.center, payload.radiusMiles);
        return;
      }

      loadMapLibre().then(function(maplibregl) {
        canvasEl.innerHTML = '';
        var initialCenter = payload.center
          ? [payload.center.lng, payload.center.lat]
          : [points[0].lng, points[0].lat];
        var map = new maplibregl.Map({
          container: canvasEl,
          style: STYLE_URLS[activeStyle],
          center: initialCenter,
          zoom: mode === 'facility' ? 13 : 11,
          attributionControl: true
        });
        mapInstance = map;
        map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
        map.scrollZoom.disable();

        var didLoadStyle = false;
        var fallbackTimer = setTimeout(function() {
          if (!didLoadStyle) {
            try { map.remove(); } catch (e) {}
            mapInstance = null;
            renderLeafletFallback(canvasEl, points, payload.center, payload.radiusMiles);
          }
        }, 7000);

        var geoJson = pointsToGeoJson(points);
        var interactionsReady = false;

        function setupLayers() {
          applyOceansideTint(map, activeStyle);
          addFacilityLayers(map, sourceId, {
            geoJson: geoJson,
            cluster: points.length > 35 && mode !== 'facility',
            radiusGeoJson: radiusGeoJson
          });
          if (!interactionsReady) {
            interactionsReady = true;
            attachCommonInteractions(map, sourceId);
          }
        }

        map.on('style.load', function() {
          didLoadStyle = true;
          clearTimeout(fallbackTimer);
          setupLayers();
          if (mode === 'facility') {
            fitMapToPoints(map, points, 13.5, false);
          } else {
            fitMapToPoints(map, points, 14, false);
          }
        });

        map.on('error', function(evt) {
          if (!didLoadStyle && evt && evt.error) {
            clearTimeout(fallbackTimer);
            try { map.remove(); } catch (e) {}
            mapInstance = null;
            renderLeafletFallback(canvasEl, points, payload.center, payload.radiusMiles);
          }
        });

        styleBtns.forEach(function(btn) {
          btn.addEventListener('click', function() {
            var next = btn.getAttribute('data-map-basemap');
            if (!next || !STYLE_URLS[next] || next === activeStyle || !mapInstance) return;
            activeStyle = next;
            updateBasemapButtons(next);
            mapInstance.setStyle(STYLE_URLS[next]);
          });
        });

        if (fitBtn) {
          fitBtn.addEventListener('click', function() {
            if (mapInstance) fitMapToPoints(mapInstance, points, mode === 'facility' ? 13.5 : 14, true);
          });
        }
      }).catch(function() {
        renderLeafletFallback(canvasEl, points, payload.center, payload.radiusMiles);
      });
    }

    if (toggleBtn && bodyEl) {
      toggleBtn.addEventListener('click', function() {
        var expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
        var next = !expanded;
        toggleBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
        toggleBtn.textContent = next ? 'Hide Map' : 'Show Neighborhood Map';
        bodyEl.hidden = !next;
        if (next) {
          if (!initialized) mountMap();
          else if (mapInstance) setTimeout(function() { mapInstance.resize(); }, 60);
        }
      });
    }

    var shouldAutoLoad = panel.getAttribute('data-map-autoload') === 'true';
    if (shouldAutoLoad && (!bodyEl || !bodyEl.hidden)) {
      if ('IntersectionObserver' in window) {
        var obs = new IntersectionObserver(function(entries) {
          if (entries.some(function(entry) { return entry.isIntersecting; })) {
            obs.disconnect();
            mountMap();
          }
        }, { rootMargin: '220px 0px' });
        obs.observe(panel);
      } else {
        mountMap();
      }
    }
  }

  /* =========================================================================
   * MODE 3: Dedicated Full-Screen Split-Pane Map Explorer (/map)
   * ========================================================================= */
  function unpackMapPointsPayload(json) {
    var rows = Array.isArray(json.rows) ? json.rows : [];
    var typeTable = ['RCFE_SMALL_BOARD_AND_CARE', 'RCFE_ASSISTED_LIVING', 'RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY'];
    var statusTable = ['Licensed', 'Probation', 'Pending', 'Closed'];
    return rows.map(function(r) {
      return {
        id: r[0],
        name: r[1],
        lat: r[2],
        lng: r[3],
        capacity: r[4],
        facilityType: typeTable[r[5]] || 'RCFE_ASSISTED_LIVING',
        status: statusTable[r[6]] || 'Licensed',
        alw: r[7] === 1,
        typeA: r[8] || 0,
        typeB: r[9] || 0,
        city: r[10] || '',
        county: r[11] || '',
        address: r[12] || '',
        zip: r[13] || '',
        phone: r[14] || '',
        searchBlob: ((r[1] || '') + ' ' + (r[10] || '') + ' ' + (r[11] || '') + ' ' + (r[12] || '') + ' ' + (r[13] || '') + ' ' + (r[0] || '')).toLowerCase()
      };
    });
  }

  function initMapExplorer(root) {
    var canvasEl = root.querySelector('[data-explorer-canvas]');
    var listEl = root.querySelector('[data-explorer-list]');
    var countEl = root.querySelector('[data-explorer-count]');
    var searchInput = root.querySelector('[data-explorer-search]');
    var sizeSelect = root.querySelector('[data-explorer-size]');
    var statusSelect = root.querySelector('[data-explorer-status]');
    var sortSelect = root.querySelector('[data-explorer-sort]');
    var zeroAChip = root.querySelector('[data-explorer-zero-a]');
    var alwChip = root.querySelector('[data-explorer-alw]');
    var resetBtn = root.querySelector('[data-explorer-reset]');
    var styleBtns = root.querySelectorAll('[data-map-basemap]');
    var metroBtns = root.querySelectorAll('[data-metro-jump]');
    var mobileTabs = root.querySelectorAll('[data-mobile-view]');
    var mobileSheet = root.querySelector('[data-mobile-sheet]');
    var fitBtn = root.querySelector('[data-map-fit]');
    if (!canvasEl || !listEl) return;

    var urlParams = new URLSearchParams(window.location.search);
    var state = {
      query: (urlParams.get('q') || urlParams.get('city') || urlParams.get('county') || urlParams.get('zip') || '').trim(),
      countyExact: (urlParams.get('county') || '').trim().toUpperCase(),
      cityExact: (urlParams.get('city') || '').trim().toUpperCase(),
      size: urlParams.get('size') || (urlParams.get('max_capacity') === '6' ? 'small' : (urlParams.get('min_capacity') === '50' ? 'large' : 'all')),
      status: urlParams.get('status') || (urlParams.get('license_status') === 'Probation' ? 'Probation' : (urlParams.get('license_status') === 'ALL' ? 'ALL' : 'Licensed')),
      zeroTypeA: urlParams.get('zero_type_a') === 'true',
      alwOnly: urlParams.get('alw_only') === 'true',
      sortBy: urlParams.get('sort_by') || 'cleanest',
      style: urlParams.get('style') === 'streets' ? 'streets' : 'light',
      focusId: (urlParams.get('focus') || '').trim(),
      initLat: urlParams.get('lat') ? Number(urlParams.get('lat')) : null,
      initLng: urlParams.get('lng') ? Number(urlParams.get('lng')) : null,
      initZoom: urlParams.get('zoom') ? Number(urlParams.get('zoom')) : null,
      selectedId: null,
      visibleLimit: 60
    };

    // Hydrate controls from URL
    if (searchInput && state.query) searchInput.value = state.query;
    if (sizeSelect) sizeSelect.value = state.size;
    if (statusSelect) statusSelect.value = state.status;
    if (sortSelect) sortSelect.value = state.sortBy;
    function syncToggleBtn(btn, active) {
      if (!btn) return;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) btn.classList.add('is-active');
      else btn.classList.remove('is-active');
    }
    syncToggleBtn(zeroAChip, state.zeroTypeA);
    syncToggleBtn(alwChip, state.alwOnly);
    styleBtns.forEach(function(btn) {
      syncToggleBtn(btn, btn.getAttribute('data-map-basemap') === state.style);
    });

    var loadedScope = null;
    var allPoints = [];
    var filteredPoints = [];
    var byId = {};
    var mapInstance = null;
    var mapInteractions = null;
    var sourceId = 'rcfe-explorer';
    var styleReady = false;

    function syncUrl() {
      try {
        var sp = new URLSearchParams();
        if (state.query) sp.set('q', state.query);
        if (state.size !== 'all') sp.set('size', state.size);
        if (state.status !== 'Licensed') sp.set('status', state.status);
        if (state.zeroTypeA) sp.set('zero_type_a', 'true');
        if (state.alwOnly) sp.set('alw_only', 'true');
        if (state.sortBy !== 'cleanest') sp.set('sort_by', state.sortBy);
        if (state.style !== 'light') sp.set('style', state.style);
        var qs = sp.toString();
        window.history.replaceState(null, '', qs ? '/map?' + qs : '/map');
      } catch (e) {}
    }

    function setHighlightedPoint(pt) {
      if (!mapInstance || !styleReady) return;
      var src = mapInstance.getSource(sourceId + '-highlight');
      if (!src) return;
      src.setData({
        type: 'FeatureCollection',
        features: pt ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: [pt.lng, pt.lat] }, properties: {} }] : []
      });
    }

    function computeFiltered() {
      var q = state.query.trim().toLowerCase();
      filteredPoints = allPoints.filter(function(p) {
        if (state.status === 'Licensed' && p.status !== 'Licensed') return false;
        if (state.status === 'Probation' && p.status !== 'Probation') return false;
        if (state.status === 'Active' && p.status !== 'Licensed' && p.status !== 'Probation') return false;
        if (state.zeroTypeA && p.typeA > 0) return false;
        if (state.alwOnly && !p.alw) return false;
        if (state.size === 'small' && !(p.capacity != null ? p.capacity <= 6 : p.facilityType === 'RCFE_SMALL_BOARD_AND_CARE')) return false;
        if (state.size === 'mid' && !(p.capacity != null && p.capacity >= 7 && p.capacity <= 49)) return false;
        if (state.size === 'large' && !(p.capacity != null && p.capacity >= 50)) return false;
        if (q && p.searchBlob.indexOf(q) === -1) return false;
        return true;
      });
    }

    function sortList(items) {
      var copy = items.slice();
      if (state.sortBy === 'beds_asc') {
        copy.sort(function(a, b) { return (a.capacity == null ? 9999 : a.capacity) - (b.capacity == null ? 9999 : b.capacity) || a.name.localeCompare(b.name); });
      } else if (state.sortBy === 'beds_desc') {
        copy.sort(function(a, b) { return (b.capacity == null ? -1 : b.capacity) - (a.capacity == null ? -1 : a.capacity) || a.name.localeCompare(b.name); });
      } else if (state.sortBy === 'name') {
        copy.sort(function(a, b) { return a.name.localeCompare(b.name); });
      } else {
        copy.sort(function(a, b) { return (a.typeA - b.typeA) || (a.typeB - b.typeB) || a.name.localeCompare(b.name); });
      }
      return copy;
    }

    function renderMobileSheet(pt) {
      if (!mobileSheet) return;
      if (!pt) {
        mobileSheet.hidden = true;
        mobileSheet.innerHTML = '';
        return;
      }
      mobileSheet.hidden = false;
      mobileSheet.innerHTML = '<div class="map-mobile-sheet-inner">'
        + '<div class="map-mobile-sheet-head">'
        + '<strong><a href="/facility/' + esc(pt.id) + '">' + esc(pt.name) + '</a></strong>'
        + '<button type="button" class="map-mobile-sheet-close" data-close-sheet aria-label="Close preview">&times;</button>'
        + '</div>'
        + '<div class="map-sidebar-meta">' + esc(pt.address || pt.city) + (pt.capacity != null ? ' · ' + pt.capacity + ' beds' : '') + ' · Type A: ' + pt.typeA + (pt.alw ? ' · Medi-Cal ALW' : '') + '</div>'
        + '<div class="map-popup-links" style="margin-top:0.5rem;">'
        + '<a class="btn-primary" href="/facility/' + esc(pt.id) + '">Full dossier &rarr;</a>'
        + '<a class="btn-secondary" href="' + buildDirectionsUrl(pt) + '" target="_blank" rel="noopener noreferrer">Directions</a>'
        + '</div></div>';
      var closeBtn = mobileSheet.querySelector('[data-close-sheet]');
      if (closeBtn) closeBtn.addEventListener('click', function() { renderMobileSheet(null); });
    }

    function renderSidebar() {
      var inView = filteredPoints;
      if (mapInstance && styleReady) {
        var b = mapInstance.getBounds();
        if (b) {
          inView = filteredPoints.filter(function(p) {
            return p.lng >= b.getWest() && p.lng <= b.getEast() && p.lat >= b.getSouth() && p.lat <= b.getNorth();
          });
        }
      }

      var sorted = sortList(inView);
      if (countEl) {
        countEl.textContent = sorted.length.toLocaleString('en-US') + ' in map view (' + filteredPoints.length.toLocaleString('en-US') + ' matching statewide)';
      }

      // Update mobile list tab badge count
      mobileTabs.forEach(function(tab) {
        if (tab.getAttribute('data-mobile-view') === 'list') {
          tab.textContent = 'List (' + sorted.length.toLocaleString('en-US') + ')';
        }
      });

      if (sorted.length === 0) {
        listEl.innerHTML = '<div class="map-empty-state"><p><strong>No facilities in this map view.</strong></p><p>Zoom out, pan to another neighborhood, or clear active filters.</p></div>';
        return;
      }

      var compareSet = getCompareSet();
      var slice = sorted.slice(0, state.visibleLimit);
      var html = slice.map(function(p) {
        var activeClass = state.selectedId === p.id ? ' is-active' : '';
        var inCompare = Boolean(compareSet[p.id]);
        var dotColor = markerColor(p);
        return '<article class="map-sidebar-card' + activeClass + '" data-card-id="' + esc(p.id) + '" tabindex="0">'
          + '<div class="map-card-top">'
          + '<span class="map-card-dot" style="background:' + dotColor + ';' + (p.alw ? 'box-shadow:0 0 0 2px #FFFFFF, 0 0 0 4px #046B99;' : '') + '" aria-hidden="true"></span>'
          + '<div class="map-card-head">'
          + '<h3 class="map-card-title"><a href="/facility/' + esc(p.id) + '">' + esc(p.name) + '</a></h3>'
          + '<div class="map-sidebar-meta">' + esc([p.address, p.city].filter(Boolean).join(', ')) + (p.county ? ' · ' + esc(p.county) + ' Co.' : '') + '</div>'
          + '</div></div>'
          + '<div class="map-card-stats tabular">'
          + '<span>' + (p.capacity != null ? esc(p.capacity) + ' beds' : markerSizeLabel(p)) + '</span>'
          + '<span class="' + (p.typeA > 0 ? 'metric-v-alert' : 'metric-v-good') + '">' + esc(p.typeA) + ' Type A</span>'
          + '<span>' + esc(p.typeB) + ' Type B</span>'
          + (p.alw ? '<span class="badge badge-alw">ALW</span>' : '')
          + (p.status !== 'Licensed' ? '<span class="badge badge-danger">' + esc(p.status) + '</span>' : '')
          + '</div>'
          + '<div class="map-card-actions">'
          + '<a href="/facility/' + esc(p.id) + '">Dossier &rarr;</a>'
          + '<button type="button" class="compare-btn' + (inCompare ? ' is-selected' : '') + '" data-compare-toggle data-facility-id="' + esc(p.id) + '" data-facility-name="' + esc(p.name) + '" aria-pressed="' + (inCompare ? 'true' : 'false') + '">' + (inCompare ? 'In Compare' : '+ Compare') + '</button>'
          + '</div></article>';
      }).join('');

      if (sorted.length > state.visibleLimit) {
        html += '<div class="map-load-more"><button type="button" class="btn-secondary" data-load-more-cards>Show more (' + Math.min(60, sorted.length - state.visibleLimit) + ' of ' + (sorted.length - state.visibleLimit).toLocaleString('en-US') + ' remaining)</button></div>';
      }

      listEl.innerHTML = html;

      listEl.querySelectorAll('[data-card-id]').forEach(function(card) {
        var id = card.getAttribute('data-card-id');
        var pt = byId[id];
        if (!pt) return;
        card.addEventListener('mouseenter', function() { setHighlightedPoint(pt); });
        card.addEventListener('mouseleave', function() {
          setHighlightedPoint(state.selectedId ? byId[state.selectedId] : null);
        });
        card.addEventListener('click', function(evt) {
          if (evt.target && evt.target.closest && evt.target.closest('a, button')) return;
          focusFacility(pt, true);
        });
      });

      var moreBtn = listEl.querySelector('[data-load-more-cards]');
      if (moreBtn) {
        moreBtn.addEventListener('click', function() {
          state.visibleLimit += 60;
          renderSidebar();
        });
      }
    }

    function focusFacility(pt, fly) {
      state.selectedId = pt.id;
      setHighlightedPoint(pt);
      if (mapInstance && styleReady) {
        if (fly) {
          mapInstance.easeTo({
            center: [pt.lng, pt.lat],
            zoom: Math.max(mapInstance.getZoom(), 14),
            duration: reducedMotion ? 0 : 480
          });
        }
        if (mapInteractions) mapInteractions.openPopupForPoint(pt);
      }
      renderMobileSheet(pt);
      listEl.querySelectorAll('[data-card-id]').forEach(function(el) {
        if (el.getAttribute('data-card-id') === pt.id) {
          el.classList.add('is-active');
          el.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
        } else {
          el.classList.remove('is-active');
        }
      });
    }

    function updateMapSource(refit) {
      computeFiltered();
      state.visibleLimit = 60;
      syncUrl();
      if (mapInstance && styleReady) {
        var src = mapInstance.getSource(sourceId);
        if (src) src.setData(pointsToGeoJson(filteredPoints));
        if (refit && filteredPoints.length > 0) {
          fitMapToPoints(mapInstance, filteredPoints, 13.5, true);
        }
      }
      renderSidebar();
    }

    function fetchScope(scope) {
      if (loadedScope === scope || (loadedScope === 'all' && scope === 'active')) {
        return Promise.resolve();
      }
      if (countEl) countEl.textContent = 'Loading California geocoded facilities…';
      return fetch('/api/v1/map-points?scope=' + encodeURIComponent(scope))
        .then(function(r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function(json) {
          loadedScope = scope;
          allPoints = unpackMapPointsPayload(json);
          byId = {};
          allPoints.forEach(function(p) { byId[p.id] = p; });
        });
    }

    function wireControls() {
      var searchTimer = null;
      if (searchInput) {
        searchInput.addEventListener('input', function() {
          clearTimeout(searchTimer);
          searchTimer = setTimeout(function() {
            state.query = searchInput.value.trim();
            updateMapSource(Boolean(state.query));
          }, 180);
        });
      }
      if (sizeSelect) {
        sizeSelect.addEventListener('change', function() {
          state.size = sizeSelect.value;
          updateMapSource(false);
        });
      }
      if (statusSelect) {
        statusSelect.addEventListener('change', function() {
          state.status = statusSelect.value;
          var neededScope = state.status === 'ALL' ? 'all' : 'active';
          fetchScope(neededScope).then(function() { updateMapSource(false); });
        });
      }
      if (sortSelect) {
        sortSelect.addEventListener('change', function() {
          state.sortBy = sortSelect.value;
          syncUrl();
          renderSidebar();
        });
      }
      if (zeroAChip) {
        zeroAChip.addEventListener('click', function() {
          state.zeroTypeA = !state.zeroTypeA;
          syncToggleBtn(zeroAChip, state.zeroTypeA);
          updateMapSource(false);
        });
      }
      if (alwChip) {
        alwChip.addEventListener('click', function() {
          state.alwOnly = !state.alwOnly;
          syncToggleBtn(alwChip, state.alwOnly);
          updateMapSource(false);
        });
      }
      if (resetBtn) {
        resetBtn.addEventListener('click', function() {
          state.query = '';
          state.size = 'all';
          state.status = 'Licensed';
          state.zeroTypeA = false;
          state.alwOnly = false;
          state.sortBy = 'cleanest';
          state.selectedId = null;
          if (searchInput) searchInput.value = '';
          if (sizeSelect) sizeSelect.value = 'all';
          if (statusSelect) statusSelect.value = 'Licensed';
          if (sortSelect) sortSelect.value = 'cleanest';
          syncToggleBtn(zeroAChip, false);
          syncToggleBtn(alwChip, false);
          setHighlightedPoint(null);
          renderMobileSheet(null);
          updateMapSource(false);
          if (mapInstance) mapInstance.fitBounds(CA_BOUNDS, { padding: 28, duration: reducedMotion ? 0 : 450 });
        });
      }
      styleBtns.forEach(function(btn) {
        btn.addEventListener('click', function() {
          var next = btn.getAttribute('data-map-basemap');
          if (!next || !STYLE_URLS[next] || next === state.style || !mapInstance) return;
          state.style = next;
          styleBtns.forEach(function(b) { syncToggleBtn(b, b.getAttribute('data-map-basemap') === next); });
          syncUrl();
          styleReady = false;
          mapInstance.setStyle(STYLE_URLS[next]);
        });
      });
      metroBtns.forEach(function(btn) {
        btn.addEventListener('click', function() {
          var key = btn.getAttribute('data-metro-jump');
          var bounds = METRO_BOUNDS[key];
          if (bounds && mapInstance) {
            mapInstance.fitBounds(bounds, { padding: 28, duration: reducedMotion ? 0 : 520 });
          }
        });
      });
      if (fitBtn) {
        fitBtn.addEventListener('click', function() {
          if (!mapInstance) return;
          if (filteredPoints.length > 0 && filteredPoints.length < allPoints.length) {
            fitMapToPoints(mapInstance, filteredPoints, 13.5, true);
          } else {
            mapInstance.fitBounds(CA_BOUNDS, { padding: 28, duration: reducedMotion ? 0 : 450 });
          }
        });
      }
      mobileTabs.forEach(function(tab) {
        tab.addEventListener('click', function() {
          var view = tab.getAttribute('data-mobile-view');
          root.setAttribute('data-active-mobile-view', view);
          mobileTabs.forEach(function(t) { syncToggleBtn(t, t === tab); });
          if (view === 'map' && mapInstance) setTimeout(function() { mapInstance.resize(); }, 60);
        });
      });
      window.addEventListener('rcfe:compare-updated', function() {
        renderSidebar();
      });
    }

    wireControls();

    var initialScope = state.status === 'ALL' ? 'all' : 'active';
    canvasEl.innerHTML = '<div class="map-loading-state">Loading interactive California map…</div>';

    var dataPromise = fetchScope(initialScope);
    if (!hasWebGL()) {
      dataPromise.then(function() {
        computeFiltered();
        renderSidebar();
        renderLeafletFallback(canvasEl, filteredPoints, null, null);
      }).catch(function() {
        canvasEl.innerHTML = '<div class="map-loading-state">Unable to load facility map data. Please refresh.</div>';
      });
      return;
    }

    Promise.all([loadMapLibre(), dataPromise]).then(function(results) {
      var maplibregl = results[0];
      computeFiltered();
      canvasEl.innerHTML = '';

      var startCenter = (state.initLat && state.initLng) ? [state.initLng, state.initLat] : CA_CENTER;
      var startZoom = state.initZoom || ((state.initLat && state.initLng) ? 13 : 5.4);

      var map = new maplibregl.Map({
        container: canvasEl,
        style: STYLE_URLS[state.style],
        center: startCenter,
        zoom: startZoom,
        attributionControl: true
      });
      mapInstance = map;
      map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
      map.addControl(new maplibregl.FullscreenControl(), 'top-right');

      var didFirstLoad = false;
      var fallbackTimer = setTimeout(function() {
        if (!didFirstLoad) {
          try { map.remove(); } catch (e) {}
          mapInstance = null;
          renderLeafletFallback(canvasEl, filteredPoints, null, null);
          renderSidebar();
        }
      }, 8000);

      var interactionsAttached = false;
      var moveTimer = null;

      map.on('style.load', function() {
        var firstTime = !didFirstLoad;
        didFirstLoad = true;
        styleReady = true;
        clearTimeout(fallbackTimer);
        applyOceansideTint(map, state.style);
        addFacilityLayers(map, sourceId, {
          geoJson: pointsToGeoJson(filteredPoints),
          cluster: true
        });
        if (!interactionsAttached) {
          interactionsAttached = true;
          mapInteractions = attachCommonInteractions(map, sourceId, function(pt) {
            state.selectedId = pt.id;
            setHighlightedPoint(pt);
            renderMobileSheet(pt);
            listEl.querySelectorAll('[data-card-id]').forEach(function(el) {
              if (el.getAttribute('data-card-id') === pt.id) {
                el.classList.add('is-active');
                el.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
              } else {
                el.classList.remove('is-active');
              }
            });
          });
        }
        if (firstTime) {
          if (state.focusId && byId[state.focusId]) {
            focusFacility(byId[state.focusId], true);
          } else if (state.initLat && state.initLng) {
            map.jumpTo({ center: [state.initLng, state.initLat], zoom: state.initZoom || 13 });
          } else if (state.query && filteredPoints.length > 0) {
            fitMapToPoints(map, filteredPoints, 13.5, false);
          } else {
            map.fitBounds(CA_BOUNDS, { padding: 28, duration: 0 });
          }
          renderSidebar();
        } else if (state.selectedId && byId[state.selectedId]) {
          setHighlightedPoint(byId[state.selectedId]);
        }
      });

      map.on('moveend', function() {
        clearTimeout(moveTimer);
        moveTimer = setTimeout(renderSidebar, 90);
      });

      map.on('error', function(evt) {
        if (!didFirstLoad && evt && evt.error) {
          clearTimeout(fallbackTimer);
          try { map.remove(); } catch (e) {}
          mapInstance = null;
          renderLeafletFallback(canvasEl, filteredPoints, null, null);
          renderSidebar();
        }
      });
    }).catch(function() {
      dataPromise.then(function() {
        computeFiltered();
        renderSidebar();
        renderLeafletFallback(canvasEl, filteredPoints, null, null);
      }).catch(function() {
        canvasEl.innerHTML = '<div class="map-loading-state">Unable to load facility map data. Please refresh.</div>';
      });
    });
  }

  function bootAllMaps() {
    document.querySelectorAll('[data-rcfe-map="embedded"], [data-rcfe-map="facility"]').forEach(initEmbeddedOrFacilityPanel);
    document.querySelectorAll('[data-rcfe-map="explorer"]').forEach(initMapExplorer);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAllMaps);
  } else {
    bootAllMaps();
  }
})();
`;
