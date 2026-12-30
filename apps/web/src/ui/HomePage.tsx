import type { CountyCatalogSummary, FacilitySearchPage, StatewideInsightsSnapshot } from "@rcfe/db";
import type { CanonicalFacility } from "@rcfe/shared";
import type { ParsedSearchQuery } from "../query-params.js";
import { CaIcon } from "./CaIcons.js";
import { NeighborhoodMapPanel } from "./InteractiveTools.js";
import { SmallHomeParadoxChart } from "./Visuals.js";

export function formatFacilityTypeShort(code: string): string {
  if (code === "RCFE_SMALL_BOARD_AND_CARE") return "Small Home (1–6 Beds)";
  if (code === "RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY") return "CCRC";
  return "Assisted Living (7+ Beds)";
}

export function StatusBadge(props: { status: CanonicalFacility["license_status"] }) {
  if (props.status === "Licensed") {
    return <span class="badge badge-licensed">{props.status}</span>;
  }
  if (props.status === "Probation" || props.status === "Closed") {
    return (
      <span class="badge badge-danger">
        <CaIcon name="warning-triangle" size="xs" />
        <span>{props.status}</span>
      </span>
    );
  }
  return <span class="badge badge-warn">{props.status}</span>;
}

function buildFacilitySummaryLine(f: CanonicalFacility): { text: string; isAlert: boolean } {
  const c = f.compliance_summary_reported;
  const bedPart =
    f.facility_type === "RCFE_SMALL_BOARD_AND_CARE"
      ? `Small residential board-and-care home${f.capacity !== null ? ` (${f.capacity} beds)` : ""}`
      : f.facility_type === "RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY"
        ? `Continuing care retirement community${f.capacity !== null ? ` (${f.capacity} beds)` : ""}`
        : `Assisted living community${f.capacity !== null ? ` (${f.capacity} beds)` : ""}`;

  if (f.license_status === "Probation") {
    return {
      text: `License on Probation under CDSS review · ${c.type_a_citations} Type A citation${c.type_a_citations === 1 ? "" : "s"} on record — review official CDSS report before touring.`,
      isAlert: true,
    };
  }
  if (f.license_status === "Closed") {
    return {
      text: `Archived closed facility${f.closed_date ? ` (closed ${f.closed_date})` : ""} · Historical CDSS compliance record retained for transparency.`,
      isAlert: true,
    };
  }
  if (c.type_a_citations > 0) {
    return {
      text: `${bedPart} · ${c.type_a_citations} Type A immediate safety citation${c.type_a_citations === 1 ? "" : "s"} reported — verify dates and correction plans.`,
      isAlert: true,
    };
  }
  const visitNote = c.total_visits > 0 ? ` across ${c.total_visits} CDSS visit${c.total_visits === 1 ? "" : "s"}` : "";
  return {
    text: `${bedPart} · Zero Type A immediate safety citations reported${visitNote}.`,
    isAlert: false,
  };
}

function buildPageUrl(params: ParsedSearchQuery, nextOffset: number): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.city) sp.set("city", params.city);
  if (params.zip) sp.set("zip", params.zip);
  if (params.county) sp.set("county", params.county);
  if (params.radius_miles !== undefined) sp.set("radius_miles", String(params.radius_miles));
  if (params.facility_type) sp.set("facility_type", params.facility_type);
  if (params.license_status && params.license_status !== "Licensed") {
    sp.set("license_status", params.license_status);
  }
  if (params.max_capacity !== undefined) sp.set("max_capacity", String(params.max_capacity));
  if (params.min_capacity !== undefined) sp.set("min_capacity", String(params.min_capacity));
  if (params.zero_type_a) sp.set("zero_type_a", "true");
  if (params.alw_only) sp.set("alw_only", "true");
  if (params.dementia_only) sp.set("dementia_only", "true");
  if (params.hospice_only) sp.set("hospice_only", "true");
  if (params.non_ambulatory_only) sp.set("non_ambulatory_only", "true");
  if (params.sort_by) sp.set("sort_by", params.sort_by);
  if (params.limit !== undefined) sp.set("limit", String(params.limit));
  if (nextOffset > 0) sp.set("offset", String(nextOffset));
  const qs = sp.toString();
  return qs ? `/?${qs}` : "/";
}

function buildExploreMapUrl(params: ParsedSearchQuery): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  else if (params.city) sp.set("city", params.city);
  else if (params.county) sp.set("county", params.county);
  else if (params.zip) sp.set("zip", params.zip);
  if (params.max_capacity === 6) sp.set("size", "small");
  else if (params.min_capacity === 50) sp.set("size", "large");
  if (params.zero_type_a) sp.set("zero_type_a", "true");
  if (params.alw_only) sp.set("alw_only", "true");
  if (params.license_status && params.license_status !== "Licensed") {
    sp.set("status", params.license_status);
  }
  const qs = sp.toString();
  return qs ? `/map?${qs}` : "/map";
}

export function FacilityCard(props: { facility: CanonicalFacility; distanceMiles: number | null }) {
  const f = props.facility;
  const c = f.compliance_summary_reported;
  const fullAddr = [f.location.address, f.location.city, f.location.state, f.location.zip]
    .filter(Boolean)
    .join(", ");
  const summary = buildFacilitySummaryLine(f);
  const isHighAttention = f.license_status === "Probation" || f.license_status === "Closed";

  return (
    <article class={isHighAttention ? "facility-card facility-card-alert" : "facility-card"}>
      <div class="facility-card-body">
        <div class="facility-card-top">
          <div class="facility-card-main">
            <h3 class="facility-name">
              <a href={`/facility/${f.cdss_facility_number}`}>{f.name}</a>
            </h3>
            <p class="facility-address">
              {fullAddr || "Address not listed by CDSS"}
              {f.location.county ? ` · ${f.location.county} County` : ""}
              {f.phone ? ` · ${f.phone}` : ""}
            </p>
            <p class={summary.isAlert ? "facility-summary-line facility-summary-line-alert" : "facility-summary-line"}>
              {summary.isAlert ? <CaIcon name="warning-triangle" size="xs" /> : null}
              <span>{summary.text}</span>
            </p>
          </div>
          <div class="badges">
            {props.distanceMiles !== null ? (
              <span class="distance-pill tabular">{props.distanceMiles.toFixed(1)} mi</span>
            ) : null}
            <StatusBadge status={f.license_status} />
            <span class="badge badge-neutral">{formatFacilityTypeShort(f.facility_type)}</span>
            {f.accepts_alw_medi_cal ? <span class="badge badge-alw">Medi-Cal ALW</span> : null}
            {f.clinical_clearances?.dementia_care_cleared ? (
              <span class="badge badge-licensed">Dementia Care</span>
            ) : null}
            {f.clinical_clearances?.hospice_waiver_approved ? (
              <span class="badge badge-neutral">Hospice Waiver</span>
            ) : null}
          </div>
        </div>
      </div>

      <div class="card-telemetry-band">
        <div class="card-metrics tabular">
          <div class="metric-item">
            <span class="metric-k">CDSS License #</span>
            <span class="metric-v mono">{f.cdss_facility_number}</span>
          </div>
          <div class="metric-item">
            <span class="metric-k">Licensed Beds</span>
            <span class="metric-v">{f.capacity !== null ? `${f.capacity} beds` : "Unspecified"}</span>
          </div>
          <div class="metric-item">
            <span class="metric-k">Type A Citations</span>
            <span class={c.type_a_citations > 0 ? "metric-v metric-v-alert" : "metric-v metric-v-good"}>
              {c.type_a_citations === 0 ? "0 (Clean)" : c.type_a_citations}
            </span>
          </div>
          <div class="metric-item">
            <span class="metric-k">Type B Citations</span>
            <span class="metric-v">{c.type_b_citations}</span>
          </div>
          <div class="metric-item">
            <span class="metric-k">Last CDSS Visit</span>
            <span class="metric-v">{c.last_visit_date ?? "None recorded"}</span>
          </div>
        </div>

        <div class="card-footer-links">
          <a href={`/facility/${f.cdss_facility_number}`}>Full compliance dossier</a>
          <a href={`/facility/${f.cdss_facility_number}.md`}>Markdown (.md)</a>
          <a class="card-footer-cdss" href={f.provenance.source_url} rel="noopener noreferrer" target="_blank">
            <span>CDSS record</span>
            <CaIcon name="external-link" size="xs" />
          </a>
          <button
            type="button"
            class="compare-btn"
            data-compare-toggle
            data-facility-id={f.cdss_facility_number}
            data-facility-name={f.name}
            aria-pressed="false"
          >
            + Compare
          </button>
        </div>
      </div>
    </article>
  );
}

export function HomePage(props: {
  summary: CountyCatalogSummary;
  page: FacilitySearchPage;
  params: ParsedSearchQuery;
  validationError?: string;
  insights?: StatewideInsightsSnapshot;
  showVisualHighlights?: boolean;
}) {
  const t = props.summary.totals;
  const { page, params } = props;
  const hasPrev = page.offset > 0;
  const hasNext = page.offset + page.hits.length < page.totalMatching;
  const prevOffset = Math.max(0, page.offset - page.limit);
  const nextOffset = page.offset + page.limit;

  return (
    <>
      <section class="hero-band" aria-label="California RCFE directory overview and search">
        <div class="container">
          <div class="hero-header">
            <h1>California Senior Care Licensing &amp; Compliance Directory</h1>
            <p class="lead">
              Search {t.totalFacilities.toLocaleString("en-US")} California Residential Care Facilities for the Elderly
              (RCFEs) using daily CDSS inspection records, deterministic Title 22 citations, and DHCS Medi-Cal Assisted
              Living Waiver rosters — free, open, and without registration.
            </p>
            <div class="hero-summary-strip tabular" aria-label="Statewide catalog summary">
              <span class="hero-summary-item">
                <strong>{t.licensed.toLocaleString("en-US")}</strong> actively licensed
              </span>
              <span class="hero-summary-item">
                <strong>{t.smallBoardAndCareLicensed.toLocaleString("en-US")}</strong> small homes (1–6 beds)
              </span>
              <span class="hero-summary-item">
                <strong>{t.assistedLivingLicensed.toLocaleString("en-US")}</strong> assisted living (7+)
              </span>
              <span class="hero-summary-item">
                <strong>{t.alwLicensed.toLocaleString("en-US")}</strong> Medi-Cal ALW
              </span>
              <span class="hero-summary-item">
                <strong>{t.geocoded.toLocaleString("en-US")}</strong> geocoded
              </span>
            </div>
          </div>

          <section class="search-card" aria-label="Search California RCFEs">
            <form
              method="get"
              action="/"
              {...({
                toolname: "search_california_rcfes",
                tooldescription:
                  "Search California Residential Care Facilities for the Elderly (RCFEs), assisted living, and 1-6 bed board-and-care homes by city, ZIP, radius, county, license status, Medi-Cal ALW, and Title 22 citations.",
              } as Record<string, string>)}
            >
              <div class="search-grid">
                <div class="field">
                  <label for="city">City</label>
                  <input id="city" name="city" type="text" placeholder="e.g. Rocklin" value={params.city ?? ""} />
                </div>
                <div class="field">
                  <label for="zip">ZIP Code</label>
                  <input id="zip" name="zip" type="text" placeholder="e.g. 95765" value={params.zip ?? ""} />
                </div>
                <div class="field">
                  <label for="radius_miles">Radius (with City/ZIP)</label>
                  <select id="radius_miles" name="radius_miles">
                    <option value="" selected={params.radius_miles === undefined}>
                      Exact City / ZIP
                    </option>
                    <option value="5" selected={params.radius_miles === 5}>
                      Within 5 miles
                    </option>
                    <option value="10" selected={params.radius_miles === 10}>
                      Within 10 miles
                    </option>
                    <option value="25" selected={params.radius_miles === 25}>
                      Within 25 miles
                    </option>
                  </select>
                </div>
                <div class="field">
                  <label for="county">County</label>
                  <input id="county" name="county" type="text" placeholder="e.g. Placer" value={params.county ?? ""} />
                </div>
                <div class="field">
                  <label for="q">Facility Name / Address</label>
                  <input id="q" name="q" type="search" placeholder="Name or street" value={params.q ?? ""} />
                </div>
                <div class="field">
                  <label for="max_capacity">Max Bed Capacity</label>
                  <select id="max_capacity" name="max_capacity">
                    <option value="" selected={params.max_capacity === undefined}>
                      Any size
                    </option>
                    <option value="6" selected={params.max_capacity === 6}>
                      Up to 6 beds
                    </option>
                    <option value="15" selected={params.max_capacity === 15}>
                      Up to 15 beds
                    </option>
                    <option value="50" selected={params.max_capacity === 50}>
                      Up to 50 beds
                    </option>
                  </select>
                </div>
                <div class="field">
                  <label for="license_status">License Status</label>
                  <select id="license_status" name="license_status">
                    <option value="Licensed" selected={params.license_status === "Licensed"}>
                      Licensed
                    </option>
                    <option value="Probation" selected={params.license_status === "Probation"}>
                      On Probation
                    </option>
                    <option value="Pending" selected={params.license_status === "Pending"}>
                      Pending
                    </option>
                    <option value="Closed" selected={params.license_status === "Closed"}>
                      Closed
                    </option>
                    <option value="ALL" selected={params.license_status === "ALL"}>
                      All Statuses
                    </option>
                  </select>
                </div>
                <div class="field">
                  <label for="sort_by">Sort Order</label>
                  <select id="sort_by" name="sort_by">
                    <option value="" selected={params.sort_by === undefined}>
                      Nearest / A–Z
                    </option>
                    <option value="cleanest_compliance" selected={params.sort_by === "cleanest_compliance"}>
                      Cleanest Record
                    </option>
                    <option value="capacity_asc" selected={params.sort_by === "capacity_asc"}>
                      Smallest First
                    </option>
                    <option value="capacity_desc" selected={params.sort_by === "capacity_desc"}>
                      Largest First
                    </option>
                    <option value="name" selected={params.sort_by === "name"}>
                      Name (A–Z)
                    </option>
                  </select>
                </div>
              </div>

              <div class="filter-bar-footer">
                <div class="checkbox-row">
                  <label class="checkbox-label" for="zero_type_a">
                    <input
                      id="zero_type_a"
                      name="zero_type_a"
                      type="checkbox"
                      value="true"
                      checked={Boolean(params.zero_type_a)}
                    />
                    Zero Type A (immediate risk) citations
                  </label>
                  <label class="checkbox-label" for="alw_only">
                    <input
                      id="alw_only"
                      name="alw_only"
                      type="checkbox"
                      value="true"
                      checked={Boolean(params.alw_only)}
                    />
                    Medi-Cal ALW participating only
                  </label>
                  <label class="checkbox-label" for="dementia_only">
                    <input
                      id="dementia_only"
                      name="dementia_only"
                      type="checkbox"
                      value="true"
                      checked={Boolean(params.dementia_only)}
                    />
                    Dementia / Memory Care cleared
                  </label>
                  <label class="checkbox-label" for="hospice_only">
                    <input
                      id="hospice_only"
                      name="hospice_only"
                      type="checkbox"
                      value="true"
                      checked={Boolean(params.hospice_only)}
                    />
                    Hospice Waiver approved
                  </label>
                  <label class="checkbox-label" for="non_ambulatory_only">
                    <input
                      id="non_ambulatory_only"
                      name="non_ambulatory_only"
                      type="checkbox"
                      value="true"
                      checked={Boolean(params.non_ambulatory_only)}
                    />
                    Non-Ambulatory beds
                  </label>
                </div>
                <div class="actions-row">
                  <a class="btn-secondary" href="/">
                    Reset
                  </a>
                  <button class="btn-primary" type="submit">
                    Search Facilities
                  </button>
                </div>
              </div>
            </form>

            <div class="search-meta-bar">
              <div class="presets">
                <span>Quick searches:</span>
                <a class="preset-link" rel="nofollow" href="/?city=Rocklin&radius_miles=10&max_capacity=6&zero_type_a=true">
                  Rocklin 10 mi (≤6 beds, 0 Type A)
                </a>
                <span class="preset-sep" aria-hidden="true">
                  &middot;
                </span>
                <a class="preset-link" rel="nofollow" href="/?county=Sacramento&alw_only=true">
                  Sacramento Medi-Cal ALW
                </a>
                <span class="preset-sep" aria-hidden="true">
                  &middot;
                </span>
                <a class="preset-link" rel="nofollow" href="/?county=Placer&sort_by=cleanest_compliance">
                  Placer Cleanest Compliance
                </a>
                <span class="preset-sep" aria-hidden="true">
                  &middot;
                </span>
                <a class="preset-link" rel="nofollow" href="/?license_status=Probation">
                  Statewide Probation Watchlist
                </a>
              </div>
              <span class="source-provenance-note">Direct links to official records on ccld.dss.ca.gov</span>
            </div>
          </section>
        </div>
      </section>

      <div class="container home-body">
        {props.validationError ? (
          <div class="alert-banner alert-banner-warn" role="alert">
            <CaIcon name="warning-triangle" size="sm" />
            <span>Invalid search filter: {props.validationError}</span>
          </div>
        ) : null}

        <section aria-label="Search results">
          <div class="results-header">
            <h2>
              {page.totalMatching.toLocaleString("en-US")}{" "}
              {page.totalMatching === 1 ? "Facility" : "Facilities"} Found
            </h2>
            <div class="results-meta tabular">
              {page.searchCenter ? (
                <span>
                  Centered on {page.searchCenter.label} ({params.radius_miles} mi radius) &middot;{" "}
                </span>
              ) : null}
              Showing {page.hits.length === 0 ? 0 : page.offset + 1}–{page.offset + page.hits.length} of{" "}
              {page.totalMatching.toLocaleString("en-US")}
            </div>
          </div>

          {page.hits.length === 0 ? (
            <div class="panel">
              <p style="margin:0;">
                No facilities matched your current filters. Try widening the radius, switching status to{" "}
                <a rel="nofollow" href="/?license_status=ALL">All Statuses</a>, or resetting filters.
              </p>
            </div>
          ) : (
            <>
              <NeighborhoodMapPanel
                hits={page.hits}
                searchCenter={page.searchCenter}
                radiusMiles={params.radius_miles}
                id="search-neighborhood-map"
                autoExpand={Boolean(page.searchCenter || params.city || params.county || params.zip)}
                exploreMapHref={buildExploreMapUrl(params)}
              />
              <div class="facility-list">
                {page.hits.map((hit) => (
                  <FacilityCard facility={hit.facility} distanceMiles={hit.distanceMiles} />
                ))}
              </div>
            </>
          )}

          {hasPrev || hasNext ? (
            <nav class="pagination" aria-label="Results pagination">
              <div>
                {hasPrev ? (
                  <a class="btn-secondary" rel="nofollow" href={buildPageUrl(params, prevOffset)}>
                    Previous page
                  </a>
                ) : null}
              </div>
              <div>
                {hasNext ? (
                  <a class="btn-secondary" rel="nofollow" href={buildPageUrl(params, nextOffset)}>
                    Next page
                  </a>
                ) : null}
              </div>
            </nav>
          ) : null}
        </section>

        {props.showVisualHighlights && props.insights ? (
          <div class="home-atlas-section">
            <SmallHomeParadoxChart
              sizeTiers={props.insights.sizeTiers}
              totalLicensed={props.insights.totals.licensed}
              totalBeds={props.insights.totals.licensedBeds}
              compact
            />
          </div>
        ) : null}
      </div>
    </>
  );
}
