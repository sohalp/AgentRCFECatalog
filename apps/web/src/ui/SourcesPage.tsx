import type { DataSourcesLedger } from "@rcfe/db";
import { CaIcon } from "./CaIcons.js";

function formatUtcTimestamp(iso: string | null): string {
  if (!iso) return "Scheduled";
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

export function SourcesPage(props: { ledger: DataSourcesLedger; baseUrl: string }) {
  const { ledger, baseUrl } = props;
  const cov = ledger.coverage;
  const clinicalPct =
    cov.licensedFacilities > 0
      ? Math.min(100, Math.round((cov.clinicalVerifiedFacilities / cov.licensedFacilities) * 100))
      : 0;

  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <span>Data Sources &amp; Verification</span>
      </nav>

      <div class="facility-card-top" style="margin-bottom:1.25rem;">
        <div>
          <h1>Data Sources, Provenance &amp; Methodology</h1>
          <p class="lead" style="margin-bottom:0.5rem;">
            Every license status, Title 22 citation summary, clinical clearance, hospital distance, and county metric
            in California RCFE Catalog comes directly from official public California and U.S. government datasets —{" "}
            <strong>never AI-generated, scraped from reviews, or pay-to-hide</strong>.
          </p>
          <div class="badges">
            <span class="badge badge-licensed">100% Public Government Records</span>
            <span class="badge badge-neutral">Deterministic Parsing (Zero LLM Synthesis)</span>
            <span class="badge badge-neutral">Independent Directory (Not a State Agency)</span>
          </div>
        </div>
        <div class="actions-row">
          <a class="btn-secondary" href="/sources.md">
            Markdown (.md)
          </a>
          <a class="btn-secondary" href="/api/v1/sources">
            Audit JSON
          </a>
          <a
            class="btn-primary"
            href="https://github.com/sohalp/AgentRCFECatalog"
            rel="noopener noreferrer"
            target="_blank"
          >
            <span>Inspect Open Source</span>
            <CaIcon name="external-link" size="xs" />
          </a>
        </div>
      </div>

      <section class="stats-strip tabular" aria-label="Live catalog verification coverage">
        <div class="stat-box">
          <span class="stat-label">CDSS Facilities Synced</span>
          <span class="stat-value">{cov.totalFacilities.toLocaleString("en-US")}</span>
          <span class="stat-note">{cov.licensedFacilities.toLocaleString("en-US")} actively licensed</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Clinical Clearances Verified</span>
          <span class="stat-value">{cov.clinicalVerifiedFacilities.toLocaleString("en-US")}</span>
          <span class="stat-note">{clinicalPct}% of licensed homes (rolling daily)</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Medi-Cal ALW Matched</span>
          <span class="stat-value">{cov.alwLicensedFacilities.toLocaleString("en-US")}</span>
          <span class="stat-note">Active DHCS roster matches</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Hospitals &amp; Counties</span>
          <span class="stat-value">
            {cov.acuteHospitals.toLocaleString("en-US")} / {cov.countiesDemographics}
          </span>
          <span class="stat-note">CA HCAI hospitals &middot; US Census counties</span>
        </div>
      </section>

      <section class="panel" id="ledger" aria-labelledby="ledger-heading">
        <h2 id="ledger-heading">Live Official Government Sync Ledger</h2>
        <p style="margin-top:0;font-size:0.875rem;color:var(--ink-secondary);">
          Queried directly from our production PostgreSQL <code>sync_runs</code> audit log. SHA-256 checksums let
          researchers, journalists, and operators verify the exact state agency file ingested on each run.
        </p>

        <div class="data-table-wrap">
          <table class="data-table tabular">
            <thead>
              <tr>
                <th>Official Agency &amp; Dataset</th>
                <th>Last Verified (UTC)</th>
                <th>Records</th>
                <th>Cadence</th>
                <th>File / SHA-256</th>
              </tr>
            </thead>
            <tbody>
              {ledger.feeds.map((feed) => (
                <tr>
                  <td>
                    <strong>{feed.agency}</strong>
                    <div style="font-size:0.82rem;color:var(--ink-secondary);margin-top:0.15rem;">
                      {feed.datasetName}
                    </div>
                    <div style="font-size:0.78rem;margin-top:0.25rem;">
                      <a href={feed.officialPortalUrl} rel="noopener noreferrer" target="_blank">
                        Official Government Portal &rarr;
                      </a>
                    </div>
                  </td>
                  <td class="mono nowrap">{formatUtcTimestamp(feed.lastSucceededAt)}</td>
                  <td class="mono">
                    {feed.recordsRead !== null ? feed.recordsRead.toLocaleString("en-US") : "—"}
                  </td>
                  <td style="font-size:0.82rem;">{feed.cadence}</td>
                  <td>
                    {feed.sourceFilename ? (
                      <div class="mono" style="font-size:0.76rem;">
                        {feed.sourceFilename}
                      </div>
                    ) : null}
                    {feed.sourceSha256 ? (
                      <span class="sha-pill mono" title={feed.sourceSha256}>
                        sha256:{feed.sourceSha256.slice(0, 12)}
                      </span>
                    ) : (
                      <span style="font-size:0.78rem;color:var(--ink-muted);">Per-record API hash</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div class="dossier-grid">
        <div>
          <section class="panel guide-prose" id="methodology" aria-labelledby="methodology-heading">
            <h2 id="methodology-heading">How Every Field Is Computed (Methodology &amp; Limits)</h2>
            <p>
              Transparency means showing both what our data proves and where state public records stop. Every badge
              and metric on this site follows open, deterministic rules you can audit in our public repository:
            </p>
            <ul class="citation-list">
              <li>
                <strong>License Status, Bed Capacity &amp; Citations (CDSS CCLD CSV):</strong> Mirrored daily from
                CDSS&apos;s official statewide RCFE transparency file. Type A citations indicate immediate health,
                safety, or personal rights risks; Type B citations indicate indirect regulatory risks. Citation
                summaries are looked up deterministically from California Title 22 CCR Div. 6 Ch. 8 and CA Health
                &amp; Safety Code statute tables — never generated by an LLM.
              </li>
              <li>
                <strong>Dementia, Delayed Egress, Hospice, Non-Ambulatory &amp; Bedridden Clearances:</strong> Parsed
                deterministically from official CDSS <code>FacilityDetail</code> client-served codes (such as{" "}
                <code>983 - RCFE / DEMENTIA</code>) and verbatim licensing clearance comments, with the exact
                unedited CDSS note printed on every verified facility page. Refreshed same-day when a facility&apos;s
                licensing record changes, plus a 150-home daily rolling sweep across California.
              </li>
              <li>
                <strong>Medi-Cal Assisted Living Waiver (DHCS ALW):</strong> Matched deterministically against
                DHCS&apos;s official ALW GIS roster by 9-digit CDSS license number, normalized street address + ZIP,
                or phone + ZIP. All ALW and non-Licensed facilities carry <code>can_route_paid_leads: false</code>{" "}
                under CA H&amp;S Code § 1569.47 and federal Anti-Kickback rules.
              </li>
              <li>
                <strong>Operator Portfolio Grouping:</strong> Sister facilities are grouped strictly by exact
                normalized CDSS <code>Licensee</code> legal entity name. Multi-facility companies that register each
                property under a separate single-purpose LLC will not automatically merge under one licensee.
              </li>
              <li>
                <strong>Nearest Hospitals &amp; ERs (CA HCAI):</strong> Straight-line PostGIS spheroid distance (
                <code>ST_Distance</code>) to active California General Acute Care Hospitals. Straight-line mileage is
                a geographic proxy and not live emergency ambulance drive time.
              </li>
              <li>
                <strong>Beds per 1,000 Seniors 75+ (US Census):</strong> Actively licensed CDSS beds divided by
                official US Census Vintage 2025 county population aged 75+ (&times; 1,000), paired with US Census
                2024 SAIPE county median household income.
              </li>
              <li>
                <strong>What Official State Records Do Not Include:</strong> Public CDSS records do not publish live
                open-bed availability, private-pay monthly rates, daily caregiver-to-resident staffing ratios, or full
                scanned LIC 809 inspection narrative PDFs (which are linked directly on{" "}
                <a href="https://www.ccld.dss.ca.gov/carefacilitysearch/" rel="noopener noreferrer" target="_blank">
                  ccld.dss.ca.gov
                </a>
                ).
              </li>
            </ul>
          </section>

          <section class="panel guide-prose" id="verify" aria-labelledby="verify-heading">
            <h2 id="verify-heading">How to Independently Verify Any Facility in 30 Seconds</h2>
            <ol class="citation-list">
              <li>
                <strong>Open the official state record directly:</strong> Click{" "}
                <strong>Official CDSS Record</strong> at the top of any facility dossier (or use the{" "}
                <strong>Verify this record &amp; official sources</strong> drawer) to jump straight to that
                facility&apos;s official <code>ccld.dss.ca.gov/carefacilitysearch/FacDetail/&lt;id&gt;</code> page
                and inspect full LIC 809 reports.
              </li>
              <li>
                <strong>Call the facility&apos;s CDSS District Licensing Office:</strong> On verified facility pages,
                check the <strong>Licensing &amp; Provenance</strong> sidebar for the assigned CDSS District Office
                name and direct phone number, or call the California CDSS Community Care Licensing Hotline at{" "}
                <span class="mono">1-844-538-8766</span>.
              </li>
              <li>
                <strong>Confirm live openings and medical fit with the administrator:</strong> Licensing clearances
                show what a home is legally authorized to provide, not whether a specific bed is open today.
              </li>
            </ol>
          </section>
        </div>

        <aside aria-label="Report a discrepancy or audit programmatically">
          <section class="panel" id="report" aria-labelledby="report-heading">
            <h2 id="report-heading">Spot a Discrepancy or Question a Record?</h2>
            <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:0.25rem;">
              Why might a detail differ from what you heard?
            </p>
            <ul class="citation-list" style="font-size:0.85rem;">
              <li>
                <strong>24–72h state publishing lag:</strong> CDSS updates its bulk state export asynchronously after
                field inspections or Plan of Correction approvals.
              </li>
              <li>
                <strong>Error in CDSS&apos;s own state file:</strong> Because we mirror official state exports
                without manual alteration, corrections to license status, citations, or clearance notes must be
                updated with the facility&apos;s CDSS Regional/District Licensing Office first.
              </li>
              <li>
                <strong>Parsing, geocoding, or sync bug on our site:</strong> Send us the 9-digit CDSS Facility
                Number and we will audit our parser immediately.
              </li>
            </ul>
            <div style="display:flex;flex-direction:column;gap:0.55rem;margin-top:0.85rem;">
              <a
                class="btn-primary"
                href="mailto:claims@californiaresidentialcarefacility.com?subject=Data%20Discrepancy%20Report%20(CDSS%20Facility%20%23)"
                style="width:100%;text-align:center;"
              >
                Email Data Discrepancy Report
              </a>
              <a
                class="btn-secondary"
                href="https://github.com/sohalp/AgentRCFECatalog/issues/new?title=Data%20Discrepancy%3A%20CDSS%20%23"
                rel="noopener noreferrer"
                target="_blank"
                style="width:100%;text-align:center;"
              >
                Open Public GitHub Issue
              </a>
            </div>
            <p style="font-size:0.8rem;color:var(--ink-muted);margin:0.75rem 0 0;">
              Urgent resident safety concern? Call CA CDSS at <span class="mono">1-844-538-8766</span> or the CA
              Long-Term Care Ombudsman at <span class="mono">1-800-231-4024</span>.
            </p>
          </section>

          <section class="panel" aria-labelledby="machine-audit-heading">
            <h2 id="machine-audit-heading">Programmatic &amp; AI Verification</h2>
            <p style="font-size:0.85rem;color:var(--ink-secondary);margin-top:0.25rem;">
              AI assistants and researchers can inspect this live audit ledger programmatically:
            </p>
            <dl class="kv-list" style="margin-bottom:0;">
              <dt>Live Audit JSON</dt>
              <dd>
                <a class="mono" href="/api/v1/sources">
                  {`${baseUrl}/api/v1/sources`}
                </a>
              </dd>
              <dt>Markdown Ledger</dt>
              <dd>
                <a class="mono" href="/sources.md">
                  /sources.md
                </a>
              </dd>
              <dt>Support &amp; Contact</dt>
              <dd>
                <a href="/support">/support</a>
              </dd>
            </dl>
          </section>
        </aside>
      </div>
    </>
  );
}
