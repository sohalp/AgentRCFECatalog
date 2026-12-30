import type { DetailedFacilityProfile, MapPointRecord, PeerBenchmarkStats } from "@rcfe/db";
import { countyToSlug } from "../repository.js";
import { CaIcon } from "./CaIcons.js";
import { FacilityInspectionTimeline, FacilityPeerBenchmarkCard } from "./FacilityVisuals.js";
import { formatFacilityTypeShort, StatusBadge } from "./HomePage.js";
import { FacilityLocationMap } from "./InteractiveTools.js";

export function FacilityPage(props: {
  profile: DetailedFacilityProfile;
  benchmark?: PeerBenchmarkStats;
  nearbyPeers?: ReadonlyArray<MapPointRecord>;
}) {
  const { profile, benchmark } = props;
  const f = profile.facility;
  const c = f.compliance_summary_reported;
  const c3 = f.compliance_summary_3yr_complaints;
  const fullAddr = [f.location.address, f.location.city, f.location.state, f.location.zip]
    .filter(Boolean)
    .join(", ");
  const cdssDetailApiUrl = `https://www.ccld.dss.ca.gov/transparencyapi/api/FacilityDetail/${f.cdss_facility_number}`;
  const discrepancyMailto = `mailto:claims@californiaresidentialcarefacility.com?subject=${encodeURIComponent(
    `Data Discrepancy: ${f.name} (CDSS #${f.cdss_facility_number})`,
  )}`;
  const discrepancyIssueUrl = `https://github.com/sohalp/AgentRCFECatalog/issues/new?title=${encodeURIComponent(
    `Data Discrepancy: CDSS #${f.cdss_facility_number} (${f.name})`,
  )}`;

  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a>
        {f.location.county ? (
          <>
            {" / "}
            <a href={`/county/${countyToSlug(f.location.county)}`}>{f.location.county} County</a>
          </>
        ) : null}
        {" / "}
        <span class="mono">CDSS #{f.cdss_facility_number}</span>
      </nav>

      {profile.statusWarning ? (
        <div
          class={f.license_status === "Pending" ? "alert-banner alert-banner-warn" : "alert-banner"}
          role="alert"
        >
          <CaIcon name="warning-triangle" size="sm" />
          <span>{profile.statusWarning}</span>
        </div>
      ) : null}

      <div class="panel">
        <div class="facility-card-top">
          <div>
            <h1>{f.name}</h1>
            <p class="facility-address">
              {fullAddr || "Street address not listed by CDSS"}
              {f.location.county ? ` · ${f.location.county} County` : ""}
              {f.phone ? (
                <>
                  {" · "}
                  <span class="nowrap">{f.phone}</span>
                </>
              ) : null}
            </p>
            <div class="badges" style="margin-top:0.75rem;">
              <StatusBadge status={f.license_status} />
              <span class="badge badge-neutral">{formatFacilityTypeShort(f.facility_type)}</span>
              {f.capacity !== null ? (
                <span class="badge badge-neutral tabular">{f.capacity} Licensed Beds</span>
              ) : null}
              {f.accepts_alw_medi_cal ? (
                <span class="badge badge-alw">Medi-Cal ALW Participating</span>
              ) : null}
              {f.clinical_clearances?.dementia_care_cleared ? (
                <span class="badge badge-licensed">Dementia Care Cleared</span>
              ) : null}
              {f.clinical_clearances?.hospice_waiver_approved ? (
                <span class="badge badge-neutral">
                  Hospice Waiver
                  {f.clinical_clearances.hospice_waiver_capacity
                    ? ` (${f.clinical_clearances.hospice_waiver_capacity})`
                    : ""}
                </span>
              ) : null}
              {f.clinical_clearances?.non_ambulatory_capacity &&
              f.clinical_clearances.non_ambulatory_capacity > 0 ? (
                <span class="badge badge-neutral tabular">
                  {f.clinical_clearances.non_ambulatory_capacity} Non-Ambulatory Beds
                </span>
              ) : null}
            </div>
          </div>

          <div class="actions-row">
            <a
              class="btn-primary"
              href={f.provenance.source_url}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span>Official CDSS Record</span>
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
            <a class="btn-secondary" href={`/facility/${f.cdss_facility_number}.md`}>
              Markdown (.md)
            </a>
            <a class="btn-secondary" href={`/api/v1/facilities/${f.cdss_facility_number}`}>
              JSON API
            </a>
          </div>
        </div>

        <div class="dossier-kpi-strip tabular">
          <div class="dossier-kpi-cell">
            <span class="stat-label">Type A Citations</span>
            <span class={c.type_a_citations > 0 ? "stat-value metric-v-alert" : "stat-value"}>
              {c.type_a_citations}
            </span>
            <span class="stat-note">Immediate safety risk</span>
          </div>
          <div class="dossier-kpi-cell">
            <span class="stat-label">Type B Citations</span>
            <span class="stat-value">{c.type_b_citations}</span>
            <span class="stat-note">Indirect regulatory risk</span>
          </div>
          <div class="dossier-kpi-cell">
            <span class="stat-label">Substantiated Complaints</span>
            <span class="stat-value">{c.substantiated_complaints}</span>
            <span class="stat-note">{c3.substantiated_allegations} in trailing 3 yrs</span>
          </div>
          <div class="dossier-kpi-cell">
            <span class="stat-label">Last CDSS Visit</span>
            <span class="stat-value">{c.last_visit_date ?? "None"}</span>
            <span class="stat-note">{c.total_visits} total visits reported</span>
          </div>
        </div>

        <details class="verify-drawer">
          <summary class="verify-drawer-summary">
            <span>Verify this record &amp; official government sources</span>
            <span class="verify-drawer-hint mono">CDSS · DHCS · HCAI · Zero AI-generated facts</span>
          </summary>
          <div class="verify-drawer-body">
            <p class="verify-drawer-lead">
              Every figure on this page is parsed deterministically from official public California government
              records (never AI-synthesized or pay-to-hide). Independently verify any detail directly at the source:
            </p>
            <dl class="verify-receipt-grid">
              <dt>Licensing, Citations &amp; Visits</dt>
              <dd>
                California CDSS CCLD State CSV (verified{" "}
                <span class="mono">{f.provenance.last_verified_at.slice(0, 10)}</span>) &middot;{" "}
                <a href={f.provenance.source_url} rel="noopener noreferrer" target="_blank">
                  Official CDSS Web Record &rarr;
                </a>
              </dd>
              <dt>Clinical Clearances &amp; Waivers</dt>
              <dd>
                {f.clinical_clearances ? (
                  <>
                    CDSS FacilityDetail API (verified{" "}
                    <span class="mono">{f.clinical_clearances.verified_at.slice(0, 10)}</span>) &middot;{" "}
                    <a href={cdssDetailApiUrl} rel="noopener noreferrer" target="_blank">
                      Raw Official CDSS JSON &rarr;
                    </a>
                  </>
                ) : (
                  <>
                    Queued for CDSS FacilityDetail rolling sync &middot;{" "}
                    <a href={f.provenance.source_url} rel="noopener noreferrer" target="_blank">
                      Check live on CDSS &rarr;
                    </a>
                  </>
                )}
              </dd>
              <dt>Medi-Cal ALW Status</dt>
              <dd>
                California DHCS Assisted Living Waiver GIS Roster &middot;{" "}
                <a
                  href="https://www.dhcs.ca.gov/services/ltc/Pages/AssistedLivingWaiver.aspx"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Official DHCS ALW Portal &rarr;
                </a>
              </dd>
              <dt>Nearest Hospitals &amp; ERs</dt>
              <dd>
                California HCAI / CHHS Licensed Healthcare Facility Listing &middot;{" "}
                <a
                  href="https://data.chhs.ca.gov/dataset/licensed-healthcare-facility-listing"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Official CHHS Dataset &rarr;
                </a>
              </dd>
            </dl>
            <div class="verify-drawer-footer">
              <a href="/sources">Live Sync Ledger, SHA-256 Checksums &amp; Methodology &rarr;</a>
              <a href={discrepancyMailto}>Report a Discrepancy</a>
            </div>
          </div>
        </details>
      </div>

      <div class="dossier-grid">
        <div>
          {benchmark ? <FacilityPeerBenchmarkCard profile={profile} benchmark={benchmark} /> : null}
          <FacilityInspectionTimeline profile={profile} />

          {f.clinical_clearances ? (
            <section class="panel" aria-labelledby="clinical-clearances-heading">
              <h2 id="clinical-clearances-heading">CDSS Clinical Clearances &amp; Waivers</h2>
              <p style="margin-top:0;font-size:0.85rem;color:var(--ink-secondary);">
                Parsed deterministically from official California CDSS FacilityDetail licensing records (verified{" "}
                <span class="mono">{f.clinical_clearances.verified_at.slice(0, 10)}</span>).{" "}
                <a href={f.provenance.source_url} rel="noopener noreferrer" target="_blank">
                  Verify on official CDSS page
                </a>{" "}
                and always confirm current bed availability and medical eligibility directly with the administrator.
              </p>
              <dl class="kv-list tabular" style="margin-bottom:0.75rem;">
                <dt>Dementia / Memory Care</dt>
                <dd>
                  {f.clinical_clearances.dementia_care_cleared
                    ? f.clinical_clearances.delayed_egress_approved
                      ? "Cleared (Delayed Egress / Secured Perimeter Approved)"
                      : "Cleared (CDSS Code 983 / Licensing Clearance)"
                    : "Not listed in CDSS clearances"}
                </dd>
                <dt>Hospice Waiver</dt>
                <dd>
                  {f.clinical_clearances.hospice_waiver_approved
                    ? f.clinical_clearances.hospice_waiver_capacity !== null
                      ? `Approved (up to ${f.clinical_clearances.hospice_waiver_capacity} residents)`
                      : "Approved (capacity not specified)"
                    : "Not listed in CDSS clearances"}
                </dd>
                <dt>Non-Ambulatory Clearance</dt>
                <dd>
                  {f.clinical_clearances.non_ambulatory_capacity !== null
                    ? f.clinical_clearances.non_ambulatory_capacity > 0
                      ? `Up to ${f.clinical_clearances.non_ambulatory_capacity} beds`
                      : "Ambulatory only (0 non-ambulatory)"
                    : "Not specified in CDSS comments"}
                </dd>
                <dt>Bedridden Clearance</dt>
                <dd>
                  {f.clinical_clearances.bedridden_capacity !== null
                    ? f.clinical_clearances.bedridden_capacity > 0
                      ? `Up to ${f.clinical_clearances.bedridden_capacity} beds`
                      : "None (0 bedridden)"
                    : "Not specified in CDSS comments"}
                </dd>
              </dl>
              {f.clinical_clearances.cdss_clearance_comments ? (
                <p style="margin:0;font-size:0.82rem;color:var(--ink-secondary);border-left:3px solid var(--border-strong);padding-left:0.65rem;">
                  <strong>Verbatim CDSS Note:</strong> {f.clinical_clearances.cdss_clearance_comments}
                </p>
              ) : null}
              {f.clinical_clearances.client_served_codes.length > 0 ? (
                <p class="source-footnote">
                  Official CDSS Client Served codes:{" "}
                  <span class="mono">{f.clinical_clearances.client_served_codes.join(", ")}</span> &middot;{" "}
                  <a href={cdssDetailApiUrl} rel="noopener noreferrer" target="_blank">
                    Inspect raw CDSS JSON
                  </a>{" "}
                  &middot; <a href="/sources#methodology">Parsing methodology</a>
                </p>
              ) : null}
            </section>
          ) : null}

          {profile.complianceSignals || (profile.repeatCitations && profile.repeatCitations.length > 0) ? (
            <section class="panel" aria-labelledby="signals-heading">
              <h2 id="signals-heading">Compliance &amp; Inspection Signals</h2>
              {profile.complianceSignals ? (
                <dl class="kv-list tabular" style="margin-bottom:0.85rem;">
                  <dt>Complaint Substantiation</dt>
                  <dd>
                    {profile.complianceSignals.complaintSubstantiationRatePct !== null
                      ? `${profile.complianceSignals.complaintSubstantiationRatePct}% (${profile.complianceSignals.substantiatedAllegations} of ${profile.complianceSignals.totalAllegations} allegations)`
                      : "No complaint allegations recorded"}
                  </dd>
                  <dt>Inspection Freshness</dt>
                  <dd>
                    {profile.complianceSignals.daysSinceLastVisit !== null
                      ? `${profile.complianceSignals.daysSinceLastVisit.toLocaleString("en-US")} days since last CDSS visit (${
                          profile.complianceSignals.inspectionFreshness === "recent"
                            ? "Visited within 12 months"
                            : profile.complianceSignals.inspectionFreshness === "moderate"
                              ? "1–2 years ago"
                              : "Over 2 years since last visit"
                        })`
                      : "No visit date recorded"}
                  </dd>
                  <dt>Administrator Changes (12m)</dt>
                  <dd>
                    {profile.complianceSignals.administratorChanges12m > 0
                      ? `${profile.complianceSignals.administratorChanges12m} recorded in trailing 12 months`
                      : "0 recorded in catalog tracking window"}
                  </dd>
                </dl>
              ) : null}
              {profile.repeatCitations && profile.repeatCitations.length > 0 ? (
                <div>
                  <h3 style="font-size:0.95rem;margin:0.5rem 0 0.4rem;">
                    Repeat Title 22 Citations ({profile.repeatCitations.length})
                  </h3>
                  <p style="margin:0 0 0.5rem;font-size:0.85rem;color:var(--ink-secondary);">
                    Statute sections cited two or more times for this facility in the current CDSS transparency window:
                  </p>
                  <ul class="citation-list">
                    {profile.repeatCitations.map((rc) => (
                      <li>
                        <strong>
                          {rc.authority} § {rc.baseSection}
                        </strong>{" "}
                        ({rc.count}&times;) — {rc.title}
                        {rc.latestPocDate ? ` · Latest POC ${rc.latestPocDate}` : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p class="source-footnote">
                Computed deterministically from official CDSS complaint, visit, and citation records — never
                AI-generated. <a href="/sources#methodology">See calculation methodology</a>.
              </p>
            </section>
          ) : null}

          <section class="panel" aria-labelledby="citations-heading">
            <h2 id="citations-heading">Deterministic Title 22 &amp; H&amp;S Code Citation Notes</h2>
            <p style="margin-top:0;font-size:0.875rem;color:var(--ink-secondary);">
              {c.window_note}. Notes are mapped deterministically from official CDSS regulation section codes —
              never AI-generated. Verify full LIC 809 inspection narratives on the{" "}
              <a href={f.provenance.source_url} rel="noopener noreferrer" target="_blank">
                official CDSS facility page
              </a>
              .
            </p>
            {c.plain_english_notes.length === 0 ? (
              <p style="margin-bottom:0;">
                No Title 22 or Health &amp; Safety Code citation numbers are reported for this facility in the
                current CDSS transparency window.
              </p>
            ) : (
              <ul class="citation-list">
                {c.plain_english_notes.map((note) => (
                  <li>{note}</li>
                ))}
              </ul>
            )}
          </section>

          <section class="panel" aria-labelledby="inspections-heading">
            <h2 id="inspections-heading">Recent CDSS Inspection &amp; Visit History</h2>
            {profile.recentInspections.length === 0 ? (
              <p style="margin-bottom:0;color:var(--ink-secondary);">
                No visit dates recorded in the current CDSS transparency dataset.
              </p>
            ) : (
              <div class="data-table-wrap">
                <table class="data-table tabular">
                  <thead>
                    <tr>
                      <th>Visit Date</th>
                      <th>CDSS Category</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profile.recentInspections.map((insp) => (
                      <tr>
                        <td class="mono">{insp.visitDate}</td>
                        <td>
                          {insp.visitCategory === "inspection"
                            ? "Evaluation / Inspection Visit"
                            : insp.visitCategory === "other"
                              ? "Other Licensing Visit"
                              : "Complaint / Additional Visit"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section class="panel" aria-labelledby="complaints-heading">
            <h2 id="complaints-heading">Complaint Investigation Log</h2>
            {profile.recentComplaints.length === 0 ? (
              <p style="margin-bottom:0;color:var(--ink-secondary);">
                No individual complaint records reported in the current CDSS transparency window.
              </p>
            ) : (
              <div class="data-table-wrap">
                <table class="data-table tabular">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Substantiated</th>
                      <th>Inconclusive</th>
                      <th>Unsubstantiated</th>
                      <th>Type A</th>
                      <th>Type B</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profile.recentComplaints.map((cmp) => (
                      <tr>
                        <td class="mono">{cmp.complaintDate ?? "Undated"}</td>
                        <td>{cmp.substantiatedCount}</td>
                        <td>{cmp.inconclusiveCount}</td>
                        <td>{cmp.unsubstantiatedCount}</td>
                        <td class={cmp.typeACount > 0 ? "metric-v-alert" : ""}>{cmp.typeACount}</td>
                        <td>{cmp.typeBCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside aria-label="Licensing details and provenance">
          <FacilityLocationMap facility={f} nearbyPeers={props.nearbyPeers} />

          {profile.nearestHospitals && profile.nearestHospitals.length > 0 ? (
            <section class="panel" aria-labelledby="hospitals-heading">
              <h2 id="hospitals-heading">Nearest Acute-Care Hospitals &amp; ERs</h2>
              <p style="margin-top:0;font-size:0.82rem;color:var(--ink-secondary);">
                Straight-line PostGIS distance (not live drive time) to active California General Acute Care
                Hospitals from{" "}
                <a
                  href="https://data.chhs.ca.gov/dataset/licensed-healthcare-facility-listing"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  CA HCAI / CHHS Open Data
                </a>
                .
              </p>
              <ul class="citation-list" style="margin-bottom:0;">
                {profile.nearestHospitals.map((h) => (
                  <li>
                    <strong>{h.facilityName}</strong>{" "}
                    <span class="mono nowrap">({h.distanceMiles.toFixed(1)} mi)</span>
                    <div style="font-size:0.82rem;color:var(--ink-secondary);margin-top:0.15rem;">
                      {h.city ? `${h.city} · ` : ""}
                      {h.hasEmergencyDept ? (h.erServiceLevel ?? "Emergency Dept") : "No Emergency Dept listed"}
                      {h.totalBeds ? ` · ${h.totalBeds.toLocaleString("en-US")} beds` : ""}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {profile.operatorPortfolio ? (
            <section class="panel" aria-labelledby="operator-heading">
              <h2 id="operator-heading">Operator Portfolio</h2>
              <p style="margin-top:0;font-size:0.85rem;color:var(--ink-secondary);">
                Licensee <strong>{profile.operatorPortfolio.licensee}</strong> is associated with{" "}
                <strong>{profile.operatorPortfolio.totalFacilities}</strong> California RCFEs (
                {profile.operatorPortfolio.licensedFacilities} licensed
                {profile.operatorPortfolio.probationFacilities > 0
                  ? `, ${profile.operatorPortfolio.probationFacilities} on Probation`
                  : ""}
                {profile.operatorPortfolio.closedFacilities > 0
                  ? `, ${profile.operatorPortfolio.closedFacilities} closed`
                  : ""}
                ).
              </p>
              <dl class="kv-list tabular" style="margin-bottom:0.75rem;">
                <dt>Portfolio Beds</dt>
                <dd>{profile.operatorPortfolio.totalLicensedBeds.toLocaleString("en-US")} licensed</dd>
                <dt>Portfolio Citations</dt>
                <dd>
                  <span class={profile.operatorPortfolio.totalTypeACitations > 0 ? "metric-v-alert" : ""}>
                    {profile.operatorPortfolio.totalTypeACitations} Type A
                  </span>{" "}
                  &middot; {profile.operatorPortfolio.totalTypeBCitations} Type B
                </dd>
              </dl>
              {profile.operatorPortfolio.sisterFacilities.length > 0 ? (
                <>
                  <h3 style="font-size:0.85rem;margin:0 0 0.4rem;color:var(--ink-secondary);">
                    Notable Sister Facilities
                  </h3>
                  <ul class="citation-list" style="margin-bottom:0;">
                    {profile.operatorPortfolio.sisterFacilities.map((sf) => (
                      <li>
                        <a href={`/facility/${sf.cdssFacilityNumber}`}>{sf.name}</a>
                        <div style="font-size:0.8rem;color:var(--ink-secondary);">
                          {sf.city ?? sf.county ?? "CA"} &middot; {sf.licenseStatus} &middot;{" "}
                          {sf.typeACitations} Type A
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              <p class="source-footnote">
                Grouped strictly by exact normalized CDSS legal <code>Licensee</code> entity name.{" "}
                <a href="/sources#methodology">See methodology &amp; LLC limits</a>.
              </p>
            </section>
          ) : null}

          <section class="panel">
            <h2>Licensing &amp; Provenance</h2>
            <dl class="kv-list">
              <dt>CDSS License #</dt>
              <dd class="mono">{f.cdss_facility_number}</dd>
              <dt>License Status</dt>
              <dd>{f.license_status}</dd>
              <dt>First Licensed</dt>
              <dd class="mono">{f.license_effective_date ?? "Not listed"}</dd>
              {f.closed_date ? (
                <>
                  <dt>Closed Date</dt>
                  <dd class="mono">{f.closed_date}</dd>
                </>
              ) : null}
              <dt>Licensed Capacity</dt>
              <dd class="tabular">{f.capacity !== null ? `${f.capacity} beds` : "Unspecified"}</dd>
              <dt>Licensee</dt>
              <dd>{f.licensee ?? "Not listed"}</dd>
              <dt>Administrator</dt>
              <dd>{f.administrator ?? "Not listed"}</dd>
              <dt>Regional Office</dt>
              <dd class="mono">{f.regional_office ?? "Not listed"}</dd>
              {f.clinical_clearances?.district_office_name ? (
                <>
                  <dt>CDSS District Office</dt>
                  <dd>
                    {f.clinical_clearances.district_office_name}
                    {f.clinical_clearances.district_office_phone ? (
                      <>
                        {" · "}
                        <a
                          class="mono nowrap"
                          href={`tel:${f.clinical_clearances.district_office_phone.replace(/[^\d+]/g, "")}`}
                        >
                          {f.clinical_clearances.district_office_phone}
                        </a>
                      </>
                    ) : null}
                  </dd>
                </>
              ) : null}
              <dt>Medi-Cal ALW</dt>
              <dd>{f.accepts_alw_medi_cal ? "Yes (DHCS Roster Matched)" : "No"}</dd>
              <dt>Coordinates</dt>
              <dd class="mono">
                {f.location.lat !== null && f.location.lng !== null
                  ? `${f.location.lat.toFixed(5)}, ${f.location.lng.toFixed(5)}`
                  : "Pending"}
              </dd>
              <dt>Last Verified</dt>
              <dd class="mono">{f.provenance.last_verified_at.slice(0, 10)}</dd>
            </dl>
            <div class="provenance-dispute-box">
              <strong>Question a fact or spot an error?</strong>
              <p>
                We mirror official state agency files daily without manual editing. Check live state records first,
                or flag a parsing/sync bug:
              </p>
              <div class="card-footer-links">
                <a href={f.provenance.source_url} rel="noopener noreferrer" target="_blank">
                  Verify live on CDSS
                </a>
                <a href={discrepancyMailto}>Report discrepancy</a>
                <a href={discrepancyIssueUrl} rel="noopener noreferrer" target="_blank">
                  GitHub Issue
                </a>
                <a href="/sources#report">Sources &amp; Audit</a>
              </div>
            </div>
          </section>

          <section class="claim-card" aria-labelledby="claim-heading">
            <h3 id="claim-heading">Are you the licensee or administrator?</h3>
            {f.license_status === "Closed" ? (
              <p style="font-size:0.875rem;color:var(--ink-secondary);margin:0.25rem 0 0;">
                CDSS lists this facility as Closed. Historical safety records remain archived for public transparency
                and cannot publish open-bed listings.
              </p>
            ) : f.license_status === "Probation" ? (
              <>
                <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:0.25rem;">
                  Verified administrators can submit factual contact or care-capability notes. Official CDSS probation
                  notices and inspection records always remain displayed.
                </p>
                <a
                  class="btn-secondary"
                  rel="nofollow"
                  href={`/facility/${f.cdss_facility_number}/claim`}
                  style="width:100%;text-align:center;"
                >
                  Claim Profile for Factual Updates
                </a>
              </>
            ) : (
              <>
                <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:0.25rem;">
                  California CDSS records show licensing, clinical clearances, and compliance history — never live
                  open-bed availability, private-pay room rates, or daily staffing schedules (such as awake night
                  staff).
                </p>
                <p style="font-size:0.85rem;color:var(--ink-primary);margin-bottom:0.85rem;">
                  <strong>Free Founding Operator Access &middot; $0 move-in commission:</strong> Share live open beds
                  and direct contact details with families and AI assistants.
                </p>
                <a
                  class="btn-primary"
                  rel="nofollow"
                  href={`/facility/${f.cdss_facility_number}/claim`}
                  style="width:100%;text-align:center;"
                >
                  Claim This Listing &amp; Post Open Beds
                </a>
              </>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
