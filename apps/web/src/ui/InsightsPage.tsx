import type { StatewideInsightsSnapshot } from "@rcfe/db";
import { CaIcon } from "./CaIcons.js";
import {
  CaliforniaCountyMap,
  SmallHomeParadoxChart,
  TopCitationsChart,
  TypeADistributionChart,
} from "./Visuals.js";

export function InsightsPage(props: { insights: StatewideInsightsSnapshot }) {
  const { insights } = props;
  const t = insights.totals;
  const zeroAPct = t.licensed > 0 ? ((t.zeroTypeALicensed / t.licensed) * 100).toFixed(1) : "0.0";
  const syncedDate = insights.lastSuccessfulSyncAt ? insights.lastSuccessfulSyncAt.slice(0, 10) : "daily";

  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <span>California Senior Care Data Atlas</span>
      </nav>

      <div class="facility-card-top" style="margin-bottom:1rem;">
        <div>
          <h1>California Senior Care Data Atlas</h1>
          <p class="lead" style="margin-bottom:0.5rem;">
            Live, accessible visual analysis of California&apos;s{" "}
            {t.licensed.toLocaleString("en-US")} actively licensed Residential Care Facilities for the Elderly (
            {t.licensedBeds.toLocaleString("en-US")} beds), updated daily from official CDSS licensing and DHCS
            Medi-Cal ALW records.
          </p>
          <span class="badge badge-neutral mono">Data verified {syncedDate}</span>
        </div>
        <div class="actions-row">
          <a class="btn-secondary" href="/insights.md">
            Markdown (.md)
          </a>
          <a class="btn-primary" href="/">
            Search Facilities
          </a>
        </div>
      </div>

      <section class="stats-strip tabular" aria-label="Statewide key metrics">
        <div class="stat-box">
          <span class="stat-label">
            <CaIcon name="file-certificate" size="xs" />
            <span>Actively Licensed RCFEs</span>
          </span>
          <span class="stat-value">{t.licensed.toLocaleString("en-US")}</span>
          <span class="stat-note">Across {t.countiesWithLicensed} of 58 counties</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">
            <CaIcon name="house" size="xs" />
            <span>Total Licensed Beds</span>
          </span>
          <span class="stat-value">{t.licensedBeds.toLocaleString("en-US")}</span>
          <span class="stat-note">Active statewide capacity</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">
            <CaIcon name="hand-heart" size="xs" />
            <span>Medi-Cal ALW Coverage</span>
          </span>
          <span class="stat-value">{t.countiesWithAlw} / 58</span>
          <span class="stat-note">{t.alwLicensed.toLocaleString("en-US")} licensed ALW homes</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">
            <CaIcon name="shield-check" size="xs" />
            <span>Zero Type A Citations</span>
          </span>
          <span class="stat-value">{zeroAPct}%</span>
          <span class="stat-note">{t.zeroTypeALicensed.toLocaleString("en-US")} licensed homes</span>
        </div>
      </section>

      <CaliforniaCountyMap
        counties={insights.counties}
        id="insights-county-map"
        defaultLens="licensed"
        heading="California 58-County Senior Care & Medi-Cal ALW Map"
      />

      <SmallHomeParadoxChart
        sizeTiers={insights.sizeTiers}
        totalLicensed={t.licensed}
        totalBeds={t.licensedBeds}
      />

      <TypeADistributionChart
        licensed={t.licensed}
        zeroTypeA={t.zeroTypeALicensed}
        oneToTwoTypeA={t.oneToTwoTypeALicensed}
        threePlusTypeA={t.threePlusTypeALicensed}
      />

      <TopCitationsChart
        topCitations={insights.topCitations}
        totalCitationsRecorded={t.totalCitationsRecorded}
      />
    </>
  );
}
