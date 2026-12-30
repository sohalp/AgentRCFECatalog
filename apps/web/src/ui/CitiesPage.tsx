import type { CityCatalogSummary, CityDirectoryRow, FacilitySearchPage } from "@rcfe/db/queries";
import { countyToSlug, formatCityDisplayName } from "../repository.js";
import { FacilityCard } from "./HomePage.js";
import { NeighborhoodMapPanel } from "./InteractiveTools.js";

const LAUNCH_CITY_SLUGS = new Set([
  "rocklin",
  "roseville",
  "sacramento",
  "folsom",
  "auburn",
  "lincoln",
]);

export function CitiesIndexPage(props: { cities: CityDirectoryRow[] }) {
  const launchCities = props.cities.filter((c) => LAUNCH_CITY_SLUGS.has(c.slug));

  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <span>California Cities</span>
      </nav>
      <h1>California Senior Care Homes (RCFEs) by City</h1>
      <p class="lead">
        Browse actively licensed Residential Care Facilities for the Elderly across{" "}
        {props.cities.length.toLocaleString("en-US")} California cities — including 1–6 bed residential
        board-and-care homes, larger assisted living communities, and Medi-Cal ALW providers.
      </p>

      {launchCities.length > 0 ? (
        <section class="panel">
          <h2>Greater Sacramento &amp; Placer Launch Metro</h2>
          <div class="stats-strip tabular" style="margin-bottom:0;">
            {launchCities.slice(0, 4).map((c) => (
              <div class="stat-box">
                <span class="stat-label">{formatCityDisplayName(c.city)}, CA</span>
                <span class="stat-value">
                  <a href={`/city/${c.slug}`}>{c.licensed.toLocaleString("en-US")} Licensed</a>
                </span>
                <span class="stat-note">
                  {c.smallBoardAndCareLicensed} small homes &middot; {c.alwLicensed} ALW
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section class="panel">
        <h2>All California Cities With Licensed RCFEs</h2>
        <div class="data-table-wrap">
          <table class="data-table tabular">
            <thead>
              <tr>
                <th>City</th>
                <th>County</th>
                <th>Actively Licensed</th>
                <th>Small Homes (1–6 Beds)</th>
                <th>Medi-Cal ALW</th>
              </tr>
            </thead>
            <tbody>
              {props.cities.map((c) => (
                <tr>
                  <td>
                    <a href={`/city/${c.slug}`}>{formatCityDisplayName(c.city)}</a>
                  </td>
                  <td>
                    {c.primaryCounty ? (
                      <a href={`/county/${countyToSlug(c.primaryCounty)}`}>{c.primaryCounty}</a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{c.licensed.toLocaleString("en-US")}</td>
                  <td>{c.smallBoardAndCareLicensed.toLocaleString("en-US")}</td>
                  <td>{c.alwLicensed.toLocaleString("en-US")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export function CityDetailPage(props: {
  summary: CityCatalogSummary;
  displayCity: string;
  page: FacilitySearchPage;
}) {
  const { summary, displayCity, page } = props;
  const t = summary.totals;
  const hasPrev = page.offset > 0;
  const hasNext = page.offset + page.hits.length < page.totalMatching;
  const encodedCity = encodeURIComponent(displayCity);

  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <a href="/cities">Cities</a>
        {summary.primaryCounty ? (
          <>
            {" / "}
            <a href={`/county/${countyToSlug(summary.primaryCounty)}`}>{summary.primaryCounty} County</a>
          </>
        ) : null}
        {" / "}
        <span>{displayCity}, CA</span>
      </nav>

      <h1>{displayCity}, CA Senior Care &amp; Board-and-Care Homes (RCFEs)</h1>
      <p class="lead">
        Verified California CDSS licensing, Title 22 compliance history, and Medi-Cal ALW status for all{" "}
        {t.licensed.toLocaleString("en-US")} actively licensed Residential Care Facilities for the Elderly in{" "}
        {displayCity}, California (sorted by cleanest inspection record).
      </p>

      <section class="stats-strip tabular" aria-label={`${displayCity} facility summary`}>
        <div class="stat-box">
          <span class="stat-label">Actively Licensed</span>
          <span class="stat-value">{t.licensed.toLocaleString("en-US")}</span>
          <span class="stat-note">{t.totalFacilities.toLocaleString("en-US")} total CDSS records</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Small Homes (1–6 Beds)</span>
          <span class="stat-value">{t.smallBoardAndCareLicensed.toLocaleString("en-US")}</span>
          <span class="stat-note">{t.assistedLivingLicensed.toLocaleString("en-US")} assisted living (7+)</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Zero Type A Citations</span>
          <span class="stat-value">{t.zeroTypeALicensed.toLocaleString("en-US")}</span>
          <span class="stat-note">Of {t.licensed} licensed homes</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Medi-Cal ALW</span>
          <span class="stat-value">{t.alwLicensed.toLocaleString("en-US")}</span>
          <span class="stat-note">{t.probation} on probation &middot; {t.closed} closed</span>
        </div>
      </section>

      <section class="panel">
        <div class="presets" style="margin-top:0;">
          <span>Filter {displayCity} area:</span>
          <a class="preset-link" rel="nofollow" href={`/?city=${encodedCity}&radius_miles=10&max_capacity=6&zero_type_a=true`}>
            Within 10 mi (≤6 beds, 0 Type A)
          </a>
          <span class="preset-sep" aria-hidden="true">
            &middot;
          </span>
          <a class="preset-link" rel="nofollow" href={`/?city=${encodedCity}&radius_miles=10`}>
            All licensed within 10 mi
          </a>
          <span class="preset-sep" aria-hidden="true">
            &middot;
          </span>
          <a class="preset-link" rel="nofollow" href={`/?city=${encodedCity}&alw_only=true`}>
            Medi-Cal ALW in {displayCity}
          </a>
          <span class="preset-sep" aria-hidden="true">
            &middot;
          </span>
          <a class="preset-link" rel="nofollow" href={`/?city=${encodedCity}&license_status=ALL`}>
            Include Closed &amp; Probation
          </a>
        </div>
      </section>

      <NeighborhoodMapPanel
        hits={page.hits}
        id="city-neighborhood-map"
        label={`${displayCity} Neighborhood Map`}
        autoExpand
        exploreMapHref={`/map?city=${encodedCity}`}
      />

      <div class="facility-list">
        {page.hits.map((hit) => (
          <FacilityCard facility={hit.facility} distanceMiles={hit.distanceMiles} />
        ))}
      </div>

      {hasPrev || hasNext ? (
        <nav class="pagination" aria-label="City pagination">
          <div>
            {hasPrev ? (
              <a
                class="btn-secondary"
                rel="nofollow"
                href={`/city/${summary.slug}?offset=${Math.max(0, page.offset - page.limit)}`}
              >
                &larr; Previous page
              </a>
            ) : null}
          </div>
          <div>
            {hasNext ? (
              <a class="btn-secondary" rel="nofollow" href={`/city/${summary.slug}?offset=${page.offset + page.limit}`}>
                Next page &rarr;
              </a>
            ) : null}
          </div>
        </nav>
      ) : null}

      <section class="panel" style="margin-top:2rem;" aria-labelledby="city-faq-heading">
        <h2 id="city-faq-heading">Frequently Asked Questions About {displayCity}, CA RCFEs</h2>
        <h3>How many licensed senior care homes (RCFEs) are in {displayCity}, CA?</h3>
        <p>
          {displayCity}, California currently has {t.licensed.toLocaleString("en-US")} actively licensed
          Residential Care Facilities for the Elderly ({t.totalFacilities.toLocaleString("en-US")} total CDSS
          records including closed and pending), of which {t.zeroTypeALicensed.toLocaleString("en-US")} have zero
          reported Type A citations.
        </p>
        <h3>How many 6-bed board-and-care homes are in {displayCity}, CA?</h3>
        <p>
          There are {t.smallBoardAndCareLicensed.toLocaleString("en-US")} actively licensed small residential
          board-and-care homes (1–6 beds) and {t.assistedLivingLicensed.toLocaleString("en-US")} larger assisted
          living communities (7+ beds) in {displayCity}, CA. Read our{" "}
          <a href="/guides/board-and-care-vs-assisted-living-california">
            6-Bed Board &amp; Care vs. Assisted Living guide
          </a>{" "}
          to compare care models.
        </p>
        <h3>Are there Medi-Cal Assisted Living Waiver (ALW) facilities in {displayCity}, CA?</h3>
        <p style="margin-bottom:0;">
          {t.alwLicensed > 0
            ? `Yes — ${t.alwLicensed} actively licensed RCFEs in ${displayCity}, CA match California's DHCS Assisted Living Waiver (ALW) roster.`
            : `No actively licensed RCFEs in ${displayCity}, CA currently match California's DHCS ALW roster. Search nearby homes within 10 miles or browse California's Medi-Cal ALW guide.`}
        </p>
      </section>
    </>
  );
}
