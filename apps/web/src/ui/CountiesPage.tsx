import type { CountyCatalogSummary, FacilitySearchPage } from "@rcfe/db";
import type { CountyDirectoryEntry } from "../repository.js";
import { FacilityCard } from "./HomePage.js";
import { NeighborhoodMapPanel } from "./InteractiveTools.js";
import { CaliforniaCountyMap } from "./Visuals.js";

export function CountiesIndexPage(props: { counties: CountyDirectoryEntry[] }) {
  const launchSlugs = new Set(["placer", "sacramento"]);
  const launchCounties = props.counties.filter((c) => launchSlugs.has(c.slug));

  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <span>All Counties</span>
      </nav>
      <h1>California RCFEs by County</h1>
      <p class="lead">
        Explore verified California Residential Care Facilities for the Elderly across all 58 counties—switch map
        lenses below for licensed homes, total beds, Medi-Cal ALW availability, and zero Type A citation rates.
      </p>

      <CaliforniaCountyMap
        counties={props.counties}
        id="counties-choropleth"
        defaultLens="licensed"
        heading="Interactive 58-County Senior Care Map"
      />

      {launchCounties.length > 0 ? (
        <section class="panel">
          <h2>Launch Metro Focus (Greater Sacramento)</h2>
          <div class="stats-strip stats-strip-2 tabular">
            {launchCounties.map((c) => (
              <div class="stat-box">
                <span class="stat-label">{c.county} County</span>
                <span class="stat-value">
                  <a href={`/county/${c.slug}`}>{c.licensed.toLocaleString("en-US")} Licensed</a>
                </span>
                <span class="stat-note">
                  {c.total.toLocaleString("en-US")} total records &middot; {c.alwLicensed} Medi-Cal ALW
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section class="panel">
        <h2>All California Counties</h2>
        <div class="data-table-wrap">
          <table class="data-table tabular">
            <thead>
              <tr>
                <th>County</th>
                <th>Actively Licensed</th>
                <th>Licensed Beds</th>
                <th>Medi-Cal ALW</th>
                <th>Zero Type A Rate</th>
                <th>Total Records</th>
              </tr>
            </thead>
            <tbody>
              {props.counties.map((c) => {
                const cleanPct =
                  c.licensed > 0 ? `${((c.zeroTypeALicensed / c.licensed) * 100).toFixed(1)}%` : "—";
                return (
                  <tr>
                    <td>
                      <a href={`/county/${c.slug}`}>{c.county}</a>
                    </td>
                    <td>{c.licensed.toLocaleString("en-US")}</td>
                    <td>{c.licensedBeds.toLocaleString("en-US")}</td>
                    <td>{c.alwLicensed.toLocaleString("en-US")}</td>
                    <td>{cleanPct}</td>
                    <td>{c.total.toLocaleString("en-US")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export function CountyDetailPage(props: {
  countyName: string;
  slug: string;
  summary: CountyCatalogSummary;
  page: FacilitySearchPage;
}) {
  const t = props.summary.totals;
  const { page } = props;
  const hasPrev = page.offset > 0;
  const hasNext = page.offset + page.hits.length < page.totalMatching;

  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <a href="/counties">Counties</a> / <span>{props.countyName} County</span>
      </nav>
      <h1>{props.countyName} County RCFEs</h1>
      <p class="lead">
        Showing actively licensed Residential Care Facilities for the Elderly in {props.countyName} County,
        California. Filter further by city, ZIP radius, or compliance history in{" "}
        <a rel="nofollow" href={`/?county=${encodeURIComponent(props.countyName)}`}>Advanced Search</a>.
      </p>

      <section class="stats-strip tabular">
        <div class="stat-box">
          <span class="stat-label">Licensed RCFEs</span>
          <span class="stat-value">{t.licensed.toLocaleString("en-US")}</span>
          <span class="stat-note">{t.totalFacilities.toLocaleString("en-US")} total records</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Small Homes (1–6 Beds)</span>
          <span class="stat-value">{t.smallBoardAndCareLicensed.toLocaleString("en-US")}</span>
          <span class="stat-note">{t.assistedLivingLicensed.toLocaleString("en-US")} assisted living</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Medi-Cal ALW</span>
          <span class="stat-value">{t.alwLicensed.toLocaleString("en-US")}</span>
          <span class="stat-note">Actively licensed ALW</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">On Probation</span>
          <span class={t.probation > 0 ? "stat-value metric-v-alert" : "stat-value"}>{t.probation}</span>
          <span class="stat-note">{t.pending} pending · {t.closed} closed</span>
        </div>
      </section>

      <NeighborhoodMapPanel
        hits={page.hits}
        id="county-neighborhood-map"
        label={`${props.countyName} County Facility Map`}
        autoExpand
        exploreMapHref={`/map?county=${encodeURIComponent(props.countyName)}`}
      />

      <div class="facility-list">
        {page.hits.map((hit) => (
          <FacilityCard facility={hit.facility} distanceMiles={hit.distanceMiles} />
        ))}
      </div>

      {hasPrev || hasNext ? (
        <nav class="pagination" aria-label="County pagination">
          <div>
            {hasPrev ? (
              <a
                class="btn-secondary"
                rel="nofollow"
                href={`/county/${props.slug}?offset=${Math.max(0, page.offset - page.limit)}`}
              >
                &larr; Previous page
              </a>
            ) : null}
          </div>
          <div>
            {hasNext ? (
              <a class="btn-secondary" rel="nofollow" href={`/county/${props.slug}?offset=${page.offset + page.limit}`}>
                Next page &rarr;
              </a>
            ) : null}
          </div>
        </nav>
      ) : null}
    </>
  );
}
