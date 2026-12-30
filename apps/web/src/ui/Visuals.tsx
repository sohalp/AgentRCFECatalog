import type { CountyDemographicsRecord, SizeTierMetric, TopCitationMetric } from "@rcfe/db";
import { raw } from "hono/html";
import {
  CALIFORNIA_COUNTY_SHAPES,
  CALIFORNIA_MAP_HEIGHT,
  CALIFORNIA_MAP_VIEWBOX,
  CALIFORNIA_MAP_WIDTH,
} from "./california-counties-map-data.js";

export interface CountyMapDatum {
  county: string;
  slug: string;
  total: number;
  licensed: number;
  licensedBeds: number;
  alwLicensed: number;
  zeroTypeALicensed: number;
  demographics?: CountyDemographicsRecord | null;
}

export type CountyMapLens = "licensed" | "beds" | "supply" | "alw" | "clean";

export const MAP_LENS_CONFIG: Record<
  CountyMapLens,
  {
    label: string;
    shortLabel: string;
    subtitle: string;
    swatches: ReadonlyArray<{ color: string; label: string }>;
  }
> = {
  licensed: {
    label: "Licensed Homes",
    shortLabel: "Homes",
    subtitle: "Actively licensed RCFEs per California county",
    swatches: [
      { color: "#EEF3F6", label: "0" },
      { color: "#D6ECF4", label: "1–15" },
      { color: "#87B8CE", label: "16–99" },
      { color: "#4993B5", label: "100–399" },
      { color: "#046B99", label: "400+" },
    ],
  },
  beds: {
    label: "Licensed Beds",
    shortLabel: "Beds",
    subtitle: "Total actively licensed resident bed capacity per county",
    swatches: [
      { color: "#EEF3F6", label: "0" },
      { color: "#D6ECF4", label: "1–500" },
      { color: "#87B8CE", label: "501–2,999" },
      { color: "#4993B5", label: "3,000–9,999" },
      { color: "#046B99", label: "10,000+" },
    ],
  },
  supply: {
    label: "Beds per 1k Seniors (75+)",
    shortLabel: "Beds / 1k 75+",
    subtitle: "Actively licensed RCFE beds per 1,000 residents aged 75+ (US Census PopEst)",
    swatches: [
      { color: "#EEF3F6", label: "No data / 0" },
      { color: "#FDE68A", label: "< 40" },
      { color: "#D6ECF4", label: "40–64" },
      { color: "#4993B5", label: "65–89" },
      { color: "#046B99", label: "90+" },
    ],
  },
  alw: {
    label: "Medi-Cal ALW Access",
    shortLabel: "Medi-Cal ALW",
    subtitle: "Counties with active DHCS Medi-Cal Assisted Living Waiver homes",
    swatches: [
      { color: "#EEF3F6", label: "No ALW homes" },
      { color: "#CFE4F2", label: "1–15" },
      { color: "#7CB1D6", label: "16–69" },
      { color: "#2672A8", label: "70–149" },
      { color: "#153D63", label: "150+" },
    ],
  },
  clean: {
    label: "Zero Type A Rate",
    shortLabel: "0 Type A %",
    subtitle: "Share of actively licensed homes with zero reported Type A citations",
    swatches: [
      { color: "#EEF3F6", label: "No licensed" },
      { color: "#FDE68A", label: "< 40%" },
      { color: "#CFEAD9", label: "40–49%" },
      { color: "#52A675", label: "50–64%" },
      { color: "#116638", label: "65%+" },
    ],
  },
};

export function fillForCountyMetric(
  lens: CountyMapLens,
  d: {
    licensed: number;
    licensedBeds: number;
    alwLicensed: number;
    cleanPct: number | null;
    bedsPer1k75: number | null;
  },
): string {
  if (lens === "licensed") {
    if (d.licensed <= 0) return "#EEF3F6";
    if (d.licensed <= 15) return "#D6ECF4";
    if (d.licensed <= 99) return "#87B8CE";
    if (d.licensed <= 399) return "#4993B5";
    return "#046B99";
  }
  if (lens === "beds") {
    if (d.licensedBeds <= 0) return "#EEF3F6";
    if (d.licensedBeds <= 500) return "#D6ECF4";
    if (d.licensedBeds <= 2999) return "#87B8CE";
    if (d.licensedBeds <= 9999) return "#4993B5";
    return "#046B99";
  }
  if (lens === "supply") {
    if (d.bedsPer1k75 === null || d.bedsPer1k75 <= 0) return "#EEF3F6";
    if (d.bedsPer1k75 < 40) return "#FDE68A";
    if (d.bedsPer1k75 < 65) return "#D6ECF4";
    if (d.bedsPer1k75 < 90) return "#4993B5";
    return "#046B99";
  }
  if (lens === "alw") {
    if (d.alwLicensed <= 0) return "#EEF3F6";
    if (d.alwLicensed <= 15) return "#CFE4F2";
    if (d.alwLicensed <= 69) return "#7CB1D6";
    if (d.alwLicensed <= 149) return "#2672A8";
    return "#153D63";
  }
  if (d.cleanPct === null) return "#EEF3F6";
  if (d.cleanPct < 40) return "#FDE68A";
  if (d.cleanPct < 50) return "#CFEAD9";
  if (d.cleanPct < 65) return "#52A675";
  return "#116638";
}

function buildCountyMapEnhancementScript(containerId: string, defaultLens: CountyMapLens): string {
  const safeId = JSON.stringify(containerId);
  const safeDefault = JSON.stringify(defaultLens);
  const legendMeta = JSON.stringify(
    Object.fromEntries(
      (Object.keys(MAP_LENS_CONFIG) as CountyMapLens[]).map((k) => [
        k,
        {
          subtitle: MAP_LENS_CONFIG[k].subtitle,
          swatches: MAP_LENS_CONFIG[k].swatches,
        },
      ]),
    ),
  );

  return `(function(){
  var root = document.getElementById(${safeId});
  if (!root) return;
  var meta = ${legendMeta};
  var activeLens = ${safeDefault};
  var buttons = root.querySelectorAll('[data-map-lens]');
  var shapes = root.querySelectorAll('[data-county-shape]');
  var legendWrap = root.querySelector('[data-map-legend]');
  var subtitleEl = root.querySelector('[data-map-subtitle]');
  var readout = root.querySelector('[data-map-readout]');
  var initialReadoutHtml = readout ? readout.innerHTML : '';
  var lockedSlug = null;

  function setLockedVisual(slug) {
    shapes.forEach(function(el) {
      if (slug && el.getAttribute('data-slug') === slug) el.classList.add('is-locked');
      else el.classList.remove('is-locked');
    });
    var chips = root.querySelectorAll('[data-quick-county]');
    chips.forEach(function(btn) {
      var active = Boolean(slug && btn.getAttribute('data-quick-county') === slug);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (active) btn.classList.add('is-active');
      else btn.classList.remove('is-active');
    });
  }

  function clearLock() {
    lockedSlug = null;
    setLockedVisual(null);
    if (readout && initialReadoutHtml) readout.innerHTML = initialReadoutHtml;
  }

  function renderLegend(lens) {
    var cfg = meta[lens];
    if (!cfg) return;
    if (subtitleEl) subtitleEl.textContent = cfg.subtitle;
    if (!legendWrap) return;
    legendWrap.innerHTML = cfg.swatches.map(function(s) {
      return '<span class="viz-legend-item"><span class="viz-swatch" style="background:' + s.color + '"></span>' + s.label + '</span>';
    }).join('');
  }

  function applyLens(lens) {
    activeLens = lens;
    buttons.forEach(function(btn) {
      var isCurrent = btn.getAttribute('data-map-lens') === lens;
      btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      if (isCurrent) btn.classList.add('is-active');
      else btn.classList.remove('is-active');
    });
    shapes.forEach(function(el) {
      var fill = el.getAttribute('data-fill-' + lens) || '#EEF3F6';
      var path = el.querySelector('path');
      if (path) path.setAttribute('fill', fill);
    });
    renderLegend(lens);
  }

  function showCounty(el, isLocked) {
    if (!readout) return;
    var name = el.getAttribute('data-name') || '';
    var slug = el.getAttribute('data-slug') || '';
    var licensed = Number(el.getAttribute('data-licensed') || '0');
    var total = Number(el.getAttribute('data-total') || '0');
    var beds = Number(el.getAttribute('data-beds') || '0');
    var alw = Number(el.getAttribute('data-alw') || '0');
    var zeroA = Number(el.getAttribute('data-zero-a') || '0');
    var pop75 = Number(el.getAttribute('data-pop75') || '0');
    var bedsPer1k = el.getAttribute('data-beds-per-1k') || '';
    var income = Number(el.getAttribute('data-income') || '0');
    var cleanPct = licensed > 0 ? ((zeroA / licensed) * 100).toFixed(1) + '%' : 'N/A';

    var html = '<div class="viz-readout-top"><h3 class="viz-readout-title">' + name + ' County</h3>'
      + (isLocked ? '<button type="button" class="viz-reset-lock" data-unlock-county>Statewide</button>' : '')
      + '</div>'
      + '<p class="viz-readout-sub">Selected county licensing, compliance, and 75+ senior supply</p>'
      + '<dl class="viz-readout-grid tabular">'
      + '<div><dt>Actively Licensed</dt><dd>' + licensed.toLocaleString('en-US') + '</dd></div>'
      + '<div><dt>Licensed Beds</dt><dd>' + beds.toLocaleString('en-US') + '</dd></div>'
      + '<div><dt>Medi-Cal ALW</dt><dd>' + alw.toLocaleString('en-US') + '</dd></div>'
      + '<div><dt>Zero Type A Rate</dt><dd>' + cleanPct + (licensed > 0 ? ' (' + zeroA.toLocaleString('en-US') + ')' : '') + '</dd></div>'
      + (pop75 > 0 ? '<div><dt>Beds / 1k Seniors 75+</dt><dd>' + (bedsPer1k || '0') + ' (' + pop75.toLocaleString('en-US') + ' pop)</dd></div>' : '')
      + (income > 0 ? '<div><dt>Median HH Income</dt><dd>$' + income.toLocaleString('en-US') + '</dd></div>' : '')
      + '</dl>';
    if (total > 0) {
      html += '<div class="viz-readout-actions">'
        + '<a class="btn-primary" href="/county/' + slug + '">Browse ' + name + ' County</a>'
        + (alw > 0 ? '<a class="btn-secondary" href="/?county=' + encodeURIComponent(name.toUpperCase()) + '&alw_only=true">ALW Homes</a>' : '')
        + '<a class="btn-secondary" href="/map?county=' + encodeURIComponent(name.toUpperCase()) + '">Pin Map</a>'
        + '</div>';
    } else {
      html += '<p class="viz-readout-empty">No CDSS-licensed RCFEs are currently recorded in ' + name + ' County.</p>';
    }
    readout.innerHTML = html;
    var unlockBtn = readout.querySelector('[data-unlock-county]');
    if (unlockBtn) unlockBtn.addEventListener('click', clearLock);
  }

  buttons.forEach(function(btn) {
    btn.addEventListener('click', function() {
      var next = btn.getAttribute('data-map-lens');
      if (next && meta[next]) applyLens(next);
    });
  });

  shapes.forEach(function(el) {
    el.addEventListener('mouseenter', function() {
      if (!lockedSlug) showCounty(el, false);
    });
    el.addEventListener('focus', function() {
      if (!lockedSlug) showCounty(el, false);
    });
  });

  var quickBtns = root.querySelectorAll('[data-quick-county]');
  quickBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      var slug = btn.getAttribute('data-quick-county');
      if (lockedSlug === slug) {
        clearLock();
        return;
      }
      var target = root.querySelector('[data-county-shape][data-slug="' + slug + '"]');
      if (target) {
        lockedSlug = slug;
        setLockedVisual(slug);
        showCounty(target, true);
      }
    });
  });
})();`;
}

export function CaliforniaCountyMap(props: {
  counties: ReadonlyArray<CountyMapDatum>;
  id?: string;
  defaultLens?: CountyMapLens;
  heading?: string;
}) {
  const containerId = props.id ?? "ca-county-choropleth";
  const defaultLens: CountyMapLens = props.defaultLens ?? "licensed";
  const byCounty = new Map<string, CountyMapDatum>();
  for (const c of props.counties) {
    byCounty.set(c.county.trim().toUpperCase(), c);
  }

  let totalLicensed = 0;
  let totalBeds = 0;
  let totalAlw = 0;
  let totalZeroA = 0;
  let countiesWithLicensed = 0;
  let countiesWithAlw = 0;

  const enrichedShapes = CALIFORNIA_COUNTY_SHAPES.map((shape) => {
    const row = byCounty.get(shape.county);
    const licensed = row?.licensed ?? 0;
    const total = row?.total ?? 0;
    const licensedBeds = row?.licensedBeds ?? 0;
    const alwLicensed = row?.alwLicensed ?? 0;
    const zeroTypeALicensed = row?.zeroTypeALicensed ?? 0;
    const cleanPct = licensed > 0 ? Number(((zeroTypeALicensed / licensed) * 100).toFixed(1)) : null;
    const pop75Plus = row?.demographics?.pop75Plus ?? 0;
    const bedsPer1k75 = row?.demographics?.bedsPer1kSeniors75Plus ?? null;
    const medianIncome = row?.demographics?.medianHouseholdIncome ?? 0;

    totalLicensed += licensed;
    totalBeds += licensedBeds;
    totalAlw += alwLicensed;
    totalZeroA += zeroTypeALicensed;
    if (licensed > 0) countiesWithLicensed += 1;
    if (alwLicensed > 0) countiesWithAlw += 1;

    return {
      ...shape,
      total,
      licensed,
      licensedBeds,
      alwLicensed,
      zeroTypeALicensed,
      cleanPct,
      pop75Plus,
      bedsPer1k75,
      medianIncome,
      fills: {
        licensed: fillForCountyMetric("licensed", { licensed, licensedBeds, alwLicensed, cleanPct, bedsPer1k75 }),
        beds: fillForCountyMetric("beds", { licensed, licensedBeds, alwLicensed, cleanPct, bedsPer1k75 }),
        supply: fillForCountyMetric("supply", { licensed, licensedBeds, alwLicensed, cleanPct, bedsPer1k75 }),
        alw: fillForCountyMetric("alw", { licensed, licensedBeds, alwLicensed, cleanPct, bedsPer1k75 }),
        clean: fillForCountyMetric("clean", { licensed, licensedBeds, alwLicensed, cleanPct, bedsPer1k75 }),
      },
    };
  });

  const statewideCleanPct = totalLicensed > 0 ? ((totalZeroA / totalLicensed) * 100).toFixed(1) : "0.0";
  const activeCfg = MAP_LENS_CONFIG[defaultLens];
  const quickCounties = [
    { slug: "los-angeles", label: "Los Angeles" },
    { slug: "orange", label: "Orange" },
    { slug: "sacramento", label: "Sacramento" },
    { slug: "san-diego", label: "San Diego" },
    { slug: "placer", label: "Placer" },
  ];

  return (
    <section class="panel viz-panel" id={containerId} aria-labelledby={`${containerId}-heading`}>
      <div class="viz-header">
        <div>
          <h2 id={`${containerId}-heading`}>{props.heading ?? "California 58-County RCFE Map"}</h2>
          <p class="viz-subtitle" data-map-subtitle>
            {activeCfg.subtitle}
          </p>
        </div>
        <div class="viz-lens-group" role="group" aria-label="Select map metric">
          {(Object.keys(MAP_LENS_CONFIG) as CountyMapLens[]).map((lensKey) => {
            const cfg = MAP_LENS_CONFIG[lensKey];
            const isActive = lensKey === defaultLens;
            return (
              <button
                type="button"
                class={isActive ? "viz-lens-btn is-active" : "viz-lens-btn"}
                data-map-lens={lensKey}
                aria-pressed={isActive ? "true" : "false"}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      <div class="viz-map-layout">
        <div class="viz-map-canvas-wrap">
          <svg
            class="viz-ca-map"
            viewBox={CALIFORNIA_MAP_VIEWBOX}
            width={CALIFORNIA_MAP_WIDTH}
            height={CALIFORNIA_MAP_HEIGHT}
            role="img"
            aria-label={`Interactive map of all 58 California counties showing ${activeCfg.label.toLowerCase()}. ${countiesWithLicensed} counties have actively licensed RCFEs and ${countiesWithAlw} counties have Medi-Cal ALW participating homes.`}
          >
            <title>California 58-County Senior Care (RCFE) Map</title>
            <desc>
              Choropleth map of all 58 California counties built from live CDSS licensing and DHCS Medi-Cal ALW data.
              Hover, focus, or click any county to inspect details or open its county directory.
            </desc>
            {enrichedShapes.map((c) => {
              const ariaText =
                c.licensed > 0
                  ? `${c.displayName} County: ${c.licensed.toLocaleString("en-US")} licensed RCFEs, ${c.licensedBeds.toLocaleString("en-US")} beds, ${c.alwLicensed.toLocaleString("en-US")} Medi-Cal ALW homes, ${c.cleanPct}% with zero Type A citations.`
                  : `${c.displayName} County: 0 actively licensed RCFEs recorded in CDSS.`;

              const commonAttrs = {
                "data-county-shape": "true",
                "data-name": c.displayName,
                "data-slug": c.slug,
                "data-total": String(c.total),
                "data-licensed": String(c.licensed),
                "data-beds": String(c.licensedBeds),
                "data-alw": String(c.alwLicensed),
                "data-zero-a": String(c.zeroTypeALicensed),
                "data-pop75": String(c.pop75Plus),
                "data-beds-per-1k": c.bedsPer1k75 !== null ? String(c.bedsPer1k75) : "",
                "data-income": String(c.medianIncome),
                "data-fill-licensed": c.fills.licensed,
                "data-fill-beds": c.fills.beds,
                "data-fill-supply": c.fills.supply,
                "data-fill-alw": c.fills.alw,
                "data-fill-clean": c.fills.clean,
              };

              if (c.total > 0) {
                return (
                  <a
                    href={`/county/${c.slug}`}
                    class="ca-county-link"
                    aria-label={ariaText}
                    {...commonAttrs}
                  >
                    <path
                      d={c.d}
                      fill={c.fills[defaultLens]}
                      stroke="#FFFFFF"
                      stroke-width="1"
                      stroke-linejoin="round"
                    >
                      <title>{ariaText}</title>
                    </path>
                  </a>
                );
              }

              return (
                <g
                  class="ca-county-empty"
                  tabindex="0"
                  role="img"
                  aria-label={ariaText}
                  {...commonAttrs}
                >
                  <path
                    d={c.d}
                    fill={c.fills[defaultLens]}
                    stroke="#FFFFFF"
                    stroke-width="1"
                    stroke-linejoin="round"
                  >
                    <title>{ariaText}</title>
                  </path>
                </g>
              );
            })}
          </svg>

          <div class="viz-legend tabular" data-map-legend aria-label="Map color legend">
            {activeCfg.swatches.map((s) => (
              <span class="viz-legend-item">
                <span class="viz-swatch" style={`background:${s.color}`}></span>
                {s.label}
              </span>
            ))}
          </div>
        </div>

        <aside class="viz-map-sidebar" aria-live="polite">
          <div class="viz-readout-card" data-map-readout>
            <h3 class="viz-readout-title">All 58 California Counties</h3>
            <p class="viz-readout-sub">Hover or tap any county on the map to inspect local totals.</p>
            <dl class="viz-readout-grid tabular">
              <div>
                <dt>Actively Licensed</dt>
                <dd>{totalLicensed.toLocaleString("en-US")}</dd>
              </div>
              <div>
                <dt>Licensed Beds</dt>
                <dd>{totalBeds.toLocaleString("en-US")}</dd>
              </div>
              <div>
                <dt>ALW Counties</dt>
                <dd>{countiesWithAlw} of 58</dd>
              </div>
              <div>
                <dt>Zero Type A Rate</dt>
                <dd>{statewideCleanPct}%</dd>
              </div>
            </dl>
            <p class="viz-readout-note">
              <strong>Key geographic gap:</strong> {countiesWithLicensed} of 58 counties have actively licensed RCFEs,
              but only <strong>{countiesWithAlw} counties</strong> have verified Medi-Cal Assisted Living Waiver (ALW)
              participating homes ({totalAlw.toLocaleString("en-US")} homes total).
            </p>
          </div>

          <div class="viz-quick-jump">
            <span class="viz-quick-label">Inspect major metros:</span>
            <div class="viz-quick-chips">
              {quickCounties.map((qc) => (
                <button type="button" class="viz-chip-btn" data-quick-county={qc.slug}>
                  {qc.label}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {raw(`<script>${buildCountyMapEnhancementScript(containerId, defaultLens)}</script>`)}
    </section>
  );
}

const TIER_COLORS: Record<SizeTierMetric["key"], string> = {
  small: "#046B99",
  mid: "#D97706",
  large: "#323A45",
  unspecified: "#7B8794",
};

const TIER_LINKS: Record<SizeTierMetric["key"], string> = {
  small: "/?max_capacity=6",
  mid: "/?min_capacity=7&max_capacity=49",
  large: "/?min_capacity=50",
  unspecified: "/",
};

export function SmallHomeParadoxChart(props: {
  sizeTiers: ReadonlyArray<SizeTierMetric>;
  totalLicensed: number;
  totalBeds: number;
  compact?: boolean;
}) {
  const tiers = props.sizeTiers.filter((t) => t.facilities > 0);
  const small = tiers.find((t) => t.key === "small");
  const large = tiers.find((t) => t.key === "large");

  const barX = 16;
  const barW = 648;
  const barH = 34;

  // Build stacked segments for facilities (row 1) and beds (row 2)
  const buildSegments = (getPct: (t: SizeTierMetric) => number) => {
    let cursor = barX;
    return tiers.map((t, idx) => {
      const pct = getPct(t);
      const isLast = idx === tiers.length - 1;
      const segW = isLast ? Math.max(0, barX + barW - cursor) : (pct / 100) * barW;
      const seg = { tier: t, x: cursor, width: segW, pct };
      cursor += segW;
      return seg;
    });
  };

  const facilitySegs = buildSegments((t) => t.facilitySharePct);
  const bedSegs = buildSegments((t) => t.bedSharePct);

  const ariaSummary = small && large
    ? `California senior care size split: Small 1 to 6 bed homes account for ${small.facilitySharePct}% of all ${props.totalLicensed.toLocaleString("en-US")} licensed facilities (${small.facilities.toLocaleString("en-US")} homes) but only ${small.bedSharePct}% of licensed beds (${small.beds.toLocaleString("en-US")} beds). Large 50-plus bed communities represent ${large.facilitySharePct}% of facilities (${large.facilities.toLocaleString("en-US")}) yet hold ${large.bedSharePct}% of all ${props.totalBeds.toLocaleString("en-US")} beds.`
    : `Distribution of ${props.totalLicensed.toLocaleString("en-US")} licensed California RCFEs and ${props.totalBeds.toLocaleString("en-US")} beds by facility capacity tier.`;

  return (
    <section class="panel viz-panel" aria-labelledby="small-home-paradox-heading">
      <div class="viz-header">
        <div>
          <h2 id="small-home-paradox-heading">The Small Home Paradox: Facilities vs. Licensed Beds</h2>
          <p class="viz-subtitle">
            {small && large ? (
              <>
                <strong>{small.facilitySharePct}% of California&apos;s licensed RCFEs</strong> are small 1–6 bed
                residential homes—yet large 50+ bed campuses hold{" "}
                <strong>{large.bedSharePct}% of all licensed beds</strong>.
              </>
            ) : (
              "Live share of actively licensed California RCFEs versus total licensed bed capacity."
            )}
          </p>
        </div>
        {props.compact ? (
          <div class="actions-row">
            <a class="btn-secondary" href="/insights">
              Explore Full Data Atlas
            </a>
          </div>
        ) : null}
      </div>

      <figure class="viz-figure">
        <svg
          class="viz-svg-full viz-paradox-desktop"
          viewBox="0 0 680 176"
          role="img"
          aria-label={ariaSummary}
        >
          <title>California Licensed RCFE Homes vs. Licensed Beds by Capacity Tier</title>
          <desc>{ariaSummary}</desc>

          <text x={barX} y="22" class="svg-row-label">
            Share of Licensed Facilities ({props.totalLicensed.toLocaleString("en-US")} homes)
          </text>
          {facilitySegs.map((s) => (
            <g>
              <rect
                x={s.x}
                y="32"
                width={s.width}
                height={barH}
                fill={TIER_COLORS[s.tier.key]}
                stroke="#FFFFFF"
                stroke-width="1.5"
              >
                <title>
                  {s.tier.label} ({s.tier.rangeLabel}): {s.tier.facilities.toLocaleString("en-US")} homes (
                  {s.pct}%)
                </title>
              </rect>
              {s.width >= 38 ? (
                <text
                  x={s.x + s.width / 2}
                  y="54"
                  text-anchor="middle"
                  class="svg-bar-pct"
                >
                  {s.pct}%
                </text>
              ) : null}
            </g>
          ))}

          <text x={barX} y="106" class="svg-row-label">
            Share of Licensed Beds ({props.totalBeds.toLocaleString("en-US")} beds)
          </text>
          {bedSegs.map((s) => (
            <g>
              <rect
                x={s.x}
                y="116"
                width={s.width}
                height={barH}
                fill={TIER_COLORS[s.tier.key]}
                stroke="#FFFFFF"
                stroke-width="1.5"
              >
                <title>
                  {s.tier.label} ({s.tier.rangeLabel}): {s.tier.beds.toLocaleString("en-US")} beds ({s.pct}%)
                </title>
              </rect>
              {s.width >= 38 ? (
                <text
                  x={s.x + s.width / 2}
                  y="138"
                  text-anchor="middle"
                  class="svg-bar-pct"
                >
                  {s.pct}%
                </text>
              ) : null}
            </g>
          ))}
        </svg>

        <div class="viz-paradox-mobile tabular" aria-hidden="true">
          <div class="viz-mbar-group">
            <div class="viz-mbar-label">
              Share of Licensed Facilities ({props.totalLicensed.toLocaleString("en-US")} homes)
            </div>
            <div class="viz-mbar-track">
              {tiers.map((t) => (
                <span
                  class="viz-mbar-seg"
                  style={`width:${t.facilitySharePct}%;background:${TIER_COLORS[t.key]}`}
                >
                  {t.facilitySharePct >= 14 ? `${t.facilitySharePct}%` : ""}
                </span>
              ))}
            </div>
          </div>
          <div class="viz-mbar-group">
            <div class="viz-mbar-label">
              Share of Licensed Beds ({props.totalBeds.toLocaleString("en-US")} beds)
            </div>
            <div class="viz-mbar-track">
              {tiers.map((t) => (
                <span
                  class="viz-mbar-seg"
                  style={`width:${t.bedSharePct}%;background:${TIER_COLORS[t.key]}`}
                >
                  {t.bedSharePct >= 14 ? `${t.bedSharePct}%` : ""}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div class="viz-tier-cards tabular">
          {tiers.map((t) => (
            <div class="viz-tier-card">
              <div class="viz-tier-head">
                <span class="viz-swatch" style={`background:${TIER_COLORS[t.key]}`}></span>
                <strong>{t.label}</strong>
                <span class="viz-tier-range">{t.rangeLabel}</span>
              </div>
              <div class="viz-tier-nums">
                <div>
                  <span class="viz-tier-k">Licensed Homes</span>
                  <span class="viz-tier-v">
                    {t.facilities.toLocaleString("en-US")}{" "}
                    <span class="viz-tier-pct">({t.facilitySharePct}%)</span>
                  </span>
                </div>
                <div>
                  <span class="viz-tier-k">Licensed Beds</span>
                  <span class="viz-tier-v">
                    {t.beds.toLocaleString("en-US")}{" "}
                    <span class="viz-tier-pct">({t.bedSharePct}%)</span>
                  </span>
                </div>
              </div>
              <a class="viz-tier-link" href={TIER_LINKS[t.key]}>
                Filter {t.rangeLabel.replace("beds", "bed")} homes &rarr;
              </a>
            </div>
          ))}
        </div>
      </figure>
    </section>
  );
}

export function TypeADistributionChart(props: {
  licensed: number;
  zeroTypeA: number;
  oneToTwoTypeA: number;
  threePlusTypeA: number;
}) {
  const denom = Math.max(props.licensed, 1);
  const buckets = [
    {
      label: "Zero Type A Citations",
      count: props.zeroTypeA,
      pct: Number(((props.zeroTypeA / denom) * 100).toFixed(1)),
      color: "#116638",
      note: "No immediate health or safety citations reported",
    },
    {
      label: "1–2 Type A Citations",
      count: props.oneToTwoTypeA,
      pct: Number(((props.oneToTwoTypeA / denom) * 100).toFixed(1)),
      color: "#D97706",
      note: "Review specific Title 22 codes and Plan of Correction dates",
    },
    {
      label: "3+ Type A Citations",
      count: props.threePlusTypeA,
      pct: Number(((props.threePlusTypeA / denom) * 100).toFixed(1)),
      color: "#9E1B1B",
      note: "Inspect recency and complaint history carefully before touring",
    },
  ];

  const barX = 16;
  const barW = 648;
  let cursor = barX;
  const segs = buckets.map((b, i) => {
    const isLast = i === buckets.length - 1;
    const width = isLast ? Math.max(0, barX + barW - cursor) : (b.pct / 100) * barW;
    const out = { ...b, x: cursor, width };
    cursor += width;
    return out;
  });

  const ariaLabel = `Type A citation distribution across ${props.licensed.toLocaleString("en-US")} actively licensed California RCFEs: ${buckets[0]!.pct}% (${props.zeroTypeA.toLocaleString("en-US")}) have zero Type A citations, ${buckets[1]!.pct}% (${props.oneToTwoTypeA.toLocaleString("en-US")}) have 1 to 2, and ${buckets[2]!.pct}% (${props.threePlusTypeA.toLocaleString("en-US")}) have 3 or more.`;

  return (
    <section class="panel viz-panel" aria-labelledby="type-a-dist-heading">
      <div class="viz-header">
        <div>
          <h2 id="type-a-dist-heading">Statewide Type A Citation Distribution</h2>
          <p class="viz-subtitle">
            How often California&apos;s {props.licensed.toLocaleString("en-US")} actively licensed RCFEs receive
            immediate-risk Type A citations across the reported CDSS window.
          </p>
        </div>
        <div class="actions-row">
          <a class="btn-secondary" rel="nofollow" href="/?zero_type_a=true">
            Search 0 Type A Homes
          </a>
        </div>
      </div>

      <svg class="viz-svg-full" viewBox="0 0 680 72" role="img" aria-label={ariaLabel}>
        <title>Statewide Type A Citation Distribution</title>
        <desc>{ariaLabel}</desc>
        {segs.map((s) => (
          <g>
            <rect
              x={s.x}
              y="14"
              width={s.width}
              height="38"
              fill={s.color}
              stroke="#FFFFFF"
              stroke-width="1.5"
            >
              <title>
                {s.label}: {s.count.toLocaleString("en-US")} homes ({s.pct}%)
              </title>
            </rect>
            {s.width >= 64 ? (
              <text x={s.x + s.width / 2} y="38" text-anchor="middle" class="svg-bar-pct">
                {s.pct}%
              </text>
            ) : null}
          </g>
        ))}
      </svg>

      <div class="viz-tier-cards tabular">
        {buckets.map((b) => (
          <div class="viz-tier-card">
            <div class="viz-tier-head">
              <span class="viz-swatch" style={`background:${b.color}`}></span>
              <strong>{b.label}</strong>
            </div>
            <div class="viz-tier-v" style="margin-top:0.35rem;font-size:1.125rem;">
              {b.count.toLocaleString("en-US")} <span class="viz-tier-pct">({b.pct}%)</span>
            </div>
            <p class="viz-card-note">{b.note}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const TOUR_QUESTIONS_BY_SECTION: Readonly<Record<string, string>> = {
  "87465": "How are medications stored, logged on MAR sheets, and double-checked during shift changes?",
  "87303": "Walk through bathrooms, ramps, and water heaters—how quickly are maintenance hazards repaired?",
  "87411": "What is the actual caregiver-to-resident ratio on day, evening, and overnight shifts?",
  "87705": "What dementia-specific training do staff complete, and how are exits secured safely?",
  "87468.1": "How do staff support resident privacy, daily choices, and family communication?",
  "87309": "Confirm that cleaning chemicals, tools, and medications are locked away from resident areas.",
  "87355": "Are all caregivers and volunteers DOJ/FBI fingerprint-cleared before working unsupervised?",
  "87412": "How does the administrator audit staff TB clearances, CPR certifications, and annual training logs?",
  "87211": "What is your policy for notifying families and CDSS after a fall, ER visit, or unusual incident?",
  "87555": "Ask to see this week's menu, kitchen cleanliness, and how special diets or hydration are tracked.",
};

function getTourQuestion(section: string): string {
  return (
    TOUR_QUESTIONS_BY_SECTION[section] ??
    "Ask the administrator how past CDSS inspection findings under this regulation were corrected and verified."
  );
}

export function TopCitationsChart(props: {
  topCitations: ReadonlyArray<TopCitationMetric>;
  totalCitationsRecorded: number;
  heading?: string;
}) {
  const items = props.topCitations.slice(0, 10);
  if (items.length === 0) return null;

  const maxCount = Math.max(...items.map((i) => i.citationCount), 1);
  const rowHeight = 40;
  const topPad = 14;
  const svgHeight = topPad + items.length * rowHeight + 12;
  const labelW = 248;
  const barAreaW = 290;
  const valueX = labelW + barAreaW + 12;

  const topItem = items[0]!;
  const ariaLabel = `Top ${items.length} most frequently cited California RCFE regulations across ${props.totalCitationsRecorded.toLocaleString("en-US")} recorded citations. #1 is ${topItem.authority} section ${topItem.baseSection} (${topItem.title}) with ${topItem.citationCount.toLocaleString("en-US")} citations across ${topItem.facilitiesCited.toLocaleString("en-US")} facilities.`;

  return (
    <section class="panel viz-panel" aria-labelledby="top-citations-heading">
      <div class="viz-header">
        <div>
          <h2 id="top-citations-heading">
            {props.heading ?? "Top 10 Most Cited California Title 22 Regulations"}
          </h2>
          <p class="viz-subtitle">
            Live ranking across {props.totalCitationsRecorded.toLocaleString("en-US")} recorded CDSS citations—showing
            the exact compliance areas families should verify in person.
          </p>
        </div>
      </div>

      <figure class="viz-figure">
        <svg
          class="viz-svg-full"
          viewBox={`0 0 720 ${svgHeight}`}
          role="img"
          aria-label={ariaLabel}
        >
          <title>Top 10 Most Cited California RCFE Regulations</title>
          <desc>{ariaLabel}</desc>
          {items.map((item, idx) => {
            const y = topPad + idx * rowHeight;
            const barW = Math.max(6, Math.round((item.citationCount / maxCount) * barAreaW));
            const shortTitle =
              item.title.length > 30 ? `${item.title.slice(0, 29).trimEnd()}…` : item.title;
            const fill = idx < 2 ? "#046B99" : idx < 5 ? "#3586AB" : "#78AFC9";
            return (
              <g>
                <text x="8" y={y + 15} class="svg-cite-code">
                  § {item.baseSection}
                </text>
                <text x="8" y={y + 30} class="svg-cite-title">
                  {shortTitle}
                </text>
                <rect
                  x={labelW}
                  y={y + 7}
                  width={barAreaW}
                  height="22"
                  rx="3"
                  fill="#EEF3F6"
                />
                <rect
                  x={labelW}
                  y={y + 7}
                  width={barW}
                  height="22"
                  rx="3"
                  fill={fill}
                >
                  <title>
                    {item.authority} § {item.baseSection} ({item.title}):{" "}
                    {item.citationCount.toLocaleString("en-US")} citations across{" "}
                    {item.facilitiesCited.toLocaleString("en-US")} facilities
                  </title>
                </rect>
                <text x={valueX} y={y + 22} class="svg-cite-val">
                  {item.citationCount.toLocaleString("en-US")} ({item.facilitiesCited.toLocaleString("en-US")} homes)
                </text>
              </g>
            );
          })}
        </svg>
      </figure>

      <div class="data-table-wrap" style="margin-top:1rem;">
        <table class="data-table tabular">
          <thead>
            <tr>
              <th>Rank &amp; Code</th>
              <th>Regulation Area</th>
              <th>Citations</th>
              <th>Facilities Cited</th>
              <th>What to Ask on a Tour</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr>
                <td class="mono" style="white-space:nowrap;">
                  #{idx + 1} &middot; § {item.baseSection}
                </td>
                <td>
                  <strong>{item.title}</strong>
                  <div class="viz-table-sub">{item.summary}</div>
                </td>
                <td>{item.citationCount.toLocaleString("en-US")}</td>
                <td>{item.facilitiesCited.toLocaleString("en-US")}</td>
                <td class="viz-tour-q">{getTourQuestion(item.baseSection)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
