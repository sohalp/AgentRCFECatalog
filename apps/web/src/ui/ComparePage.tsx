import type { FacilityComparisonResult } from "@rcfe/db";
import type { CanonicalFacility } from "@rcfe/shared";
import { raw } from "hono/html";
import { formatFacilityTypeShort, StatusBadge } from "./HomePage.js";

function truncateName(name: string, maxLen = 26): string {
  return name.length > maxLen ? `${name.slice(0, maxLen - 1).trimEnd()}…` : name;
}

function CompareVisualBars(props: { facilities: ReadonlyArray<CanonicalFacility> }) {
  const list = props.facilities;
  if (list.length < 2) return null;

  const metrics = [
    {
      label: "Type A Citations",
      subtitle: "Lower is better (immediate safety risk)",
      getVal: (f: CanonicalFacility) => f.compliance_summary_reported.type_a_citations,
      barColor: (v: number) => (v === 0 ? "#116638" : v <= 2 ? "#D97706" : "#9E1B1B"),
      unit: "",
    },
    {
      label: "Type B Citations",
      subtitle: "Indirect regulatory risk",
      getVal: (f: CanonicalFacility) => f.compliance_summary_reported.type_b_citations,
      barColor: (v: number) => (v === 0 ? "#116638" : v <= 3 ? "#4993B5" : "#B45309"),
      unit: "",
    },
    {
      label: "Substantiated Complaints",
      subtitle: "Confirmed CDSS allegations",
      getVal: (f: CanonicalFacility) => f.compliance_summary_reported.substantiated_complaints,
      barColor: (v: number) => (v === 0 ? "#116638" : "#9E1B1B"),
      unit: "",
    },
    {
      label: "Licensed Bed Capacity",
      subtitle: "1–6 beds = residential home; 7+ = assisted living",
      getVal: (f: CanonicalFacility) => f.capacity ?? 0,
      barColor: (v: number) => (v <= 6 ? "#046B99" : "#323A45"),
      unit: " beds",
    },
  ];

  const barX = 210;
  const barW = 360;
  const itemRowH = 26;
  const groupPad = 36;
  const groupHeight = groupPad + list.length * itemRowH + 10;
  const totalH = 12 + metrics.length * groupHeight;

  const ariaSummary = `Side-by-side visual bar comparison of ${list.length} California RCFEs across Type A citations, Type B citations, substantiated complaints, and licensed bed capacity.`;

  return (
    <section class="panel viz-panel" aria-labelledby="compare-visual-heading">
      <div class="viz-header">
        <div>
          <h2 id="compare-visual-heading">Visual Side-by-Side Compliance &amp; Size Comparison</h2>
          <p class="viz-subtitle">
            Proportional comparison of official CDSS citation counts, substantiated complaints, and licensed bed
            capacity across your {list.length} selected homes.
          </p>
        </div>
      </div>

      <figure class="viz-figure">
        <svg class="viz-svg-full" viewBox={`0 0 680 ${totalH}`} role="img" aria-label={ariaSummary}>
          <title>Side-by-Side Facility Compliance and Capacity Comparison</title>
          <desc>{ariaSummary}</desc>

          {metrics.map((m, mIdx) => {
            const gY = 12 + mIdx * groupHeight;
            const maxVal = Math.max(...list.map((f) => m.getVal(f)), 1);

            return (
              <g>
                <text x="6" y={gY + 14} class="svg-row-label">
                  {m.label}
                </text>
                <text x="6" y={gY + 28} class="svg-cite-title">
                  {m.subtitle}
                </text>

                {list.map((f, fIdx) => {
                  const val = m.getVal(f);
                  const rowY = gY + groupPad + fIdx * itemRowH;
                  const fillW = val === 0 ? 4 : Math.max(8, Math.round((val / maxVal) * barW));
                  const fill = m.barColor(val);
                  return (
                    <g>
                      <text x="12" y={rowY + 15} class="svg-cite-title" fill="#1F2229">
                        {truncateName(f.name, 27)}
                      </text>
                      <rect x={barX} y={rowY + 3} width={barW} height="16" rx="3" fill="#EEF3F6" />
                      <rect x={barX} y={rowY + 3} width={fillW} height="16" rx="3" fill={fill}>
                        <title>
                          {f.name}: {val.toLocaleString("en-US")}
                          {m.unit} {m.label.toLowerCase()}
                        </title>
                      </rect>
                      <text x={barX + barW + 12} y={rowY + 15} class="svg-cite-val">
                        {val.toLocaleString("en-US")}
                        {m.unit}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </figure>
    </section>
  );
}

export function ComparePage(props: {
  result: FacilityComparisonResult;
  shareUrl: string;
  rawIdsParam: string;
}) {
  const { result, shareUrl, rawIdsParam } = props;
  const list = result.facilities;
  const idsQuery = list.map((f) => f.cdss_facility_number).join(",");
  const hasAlerts = list.some((f) => f.license_status !== "Licensed");

  // Deterministic cleanest-record helper (strictly based on CDSS counts, only when >=2 actively licensed)
  const licensedList = list.filter((f) => f.license_status === "Licensed");
  const cleanestId =
    licensedList.length >= 2
      ? [...licensedList].sort((a, b) => {
          const ca = a.compliance_summary_reported;
          const cb = b.compliance_summary_reported;
          if (ca.type_a_citations !== cb.type_a_citations) return ca.type_a_citations - cb.type_a_citations;
          if (ca.type_b_citations !== cb.type_b_citations) return ca.type_b_citations - cb.type_b_citations;
          return ca.substantiated_complaints - cb.substantiated_complaints;
        })[0]?.cdss_facility_number ?? null
      : null;

  const copyScript = `(function(){
  var btn = document.getElementById('copy-compare-link');
  var status = document.getElementById('copy-compare-status');
  if (!btn) return;
  btn.addEventListener('click', function() {
    var url = btn.getAttribute('data-share-url') || window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function() {
        if (status) status.textContent = 'Comparison link copied to clipboard.';
      }).catch(function() {
        if (status) status.textContent = 'Copy the URL directly from your browser address bar.';
      });
    } else if (status) {
      status.textContent = 'Copy the URL directly from your browser address bar.';
    }
  });
})();`;

  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <span>Compare Facilities</span>
      </nav>

      <div class="facility-card-top" style="margin-bottom:1rem;">
        <div>
          <h1>Side-by-Side California RCFE Comparison</h1>
          <p class="lead" style="margin-bottom:0.5rem;">
            Compare up to 5 California senior care homes side by side on CDSS license status, bed capacity,
            Type A/B citations, substantiated complaints, and Medi-Cal ALW participation—with a shareable link
            for family members.
          </p>
        </div>
        {list.length > 0 ? (
          <div class="actions-row">
            <button
              type="button"
              id="copy-compare-link"
              class="btn-primary"
              data-share-url={shareUrl}
            >
              Copy Share Link
            </button>
            <a class="btn-secondary" rel="nofollow" href={`/compare.md?ids=${encodeURIComponent(idsQuery)}`}>
              Markdown (.md)
            </a>
          </div>
        ) : null}
      </div>

      <p id="copy-compare-status" class="viz-card-note" aria-live="polite" style="margin-bottom:1rem;"></p>

      <section class="panel" aria-label="Choose facilities to compare">
        <form method="get" action="/compare" class="compare-form">
          <div class="field" style="flex:1;min-width:240px;">
            <label for="compare-ids-input">CDSS Facility Numbers (2–5 comma-separated 9-digit IDs)</label>
            <input
              id="compare-ids-input"
              name="ids"
              type="text"
              placeholder="e.g. 312700311, 312701001, 312700574"
              value={rawIdsParam || idsQuery}
            />
          </div>
          <div class="actions-row" style="align-self:flex-end;">
            <button class="btn-primary" type="submit">
              Compare Facilities
            </button>
            <a class="btn-secondary" href="/">
              Browse Directory to Pick
            </a>
          </div>
        </form>

        <div class="presets">
          <span>Try a live California example:</span>
          <a class="preset-link" rel="nofollow" href="/compare?ids=312700311,312701001,312700574">
            Placer County: 6-Bed Homes vs. 100-Bed Campus
          </a>
          <span class="preset-sep" aria-hidden="true">
            &middot;
          </span>
          <a class="preset-link" rel="nofollow" href="/compare?ids=312700311,317005428">
            Rocklin: Clean-Record Small Home vs. Assisted Living
          </a>
        </div>
      </section>

      {result.missingIds.length > 0 ? (
        <div class="alert-banner alert-banner-warn" role="alert">
          Could not find CDSS facility record(s) for: <span class="mono">{result.missingIds.join(", ")}</span>.
          Verify 9-digit CDSS license numbers via <a href="/">Directory Search</a>.
        </div>
      ) : null}

      {hasAlerts ? (
        <div class="alert-banner" role="alert">
          REGULATORY NOTICE: One or more compared facilities is not actively Licensed (Probation, Pending, or
          Closed). Review license status carefully before contacting or visiting.
        </div>
      ) : null}

      {list.length === 0 ? (
        <section class="panel">
          <h2>How to Build a Comparison Shortlist</h2>
          <p style="margin-bottom:0;">
            Click <strong>+ Compare</strong> on any facility card while searching the{" "}
            <a href="/">California RCFE Directory</a>, browsing <a href="/cities">Cities</a>, or exploring{" "}
            <a href="/counties">Counties</a>. Once you pick 2 to 5 homes, click{" "}
            <strong>Compare Side-by-Side</strong> in the tray at the bottom of your screen—or paste 9-digit CDSS
            facility numbers above.
          </p>
        </section>
      ) : (
        <>
          <CompareVisualBars facilities={list} />

          <section class="panel" aria-labelledby="compare-matrix-heading">
            <h2 id="compare-matrix-heading">Detailed Side-by-Side Regulatory Matrix</h2>
            <p class="viz-subtitle" style="margin-bottom:1rem;">
              All metrics come deterministically from California CDSS CCLD and DHCS ALW records. Zero subjective
              ratings or paid placement.
            </p>
            <div class="data-table-wrap">
              <table class="data-table compare-table tabular">
                <thead>
                  <tr>
                    <th scope="col">Metric</th>
                    {list.map((f) => {
                      const remaining = list
                        .filter((other) => other.cdss_facility_number !== f.cdss_facility_number)
                        .map((other) => other.cdss_facility_number)
                        .join(",");
                      return (
                        <th scope="col">
                          <div>
                            <a href={`/facility/${f.cdss_facility_number}`}>{f.name}</a>
                          </div>
                          <div class="mono" style="font-weight:400;margin-top:0.2rem;">
                            CDSS #{f.cdss_facility_number}
                          </div>
                          {cleanestId === f.cdss_facility_number ? (
                            <span class="badge badge-licensed" style="margin-top:0.35rem;display:inline-block;">
                              Fewest Reported Citations
                            </span>
                          ) : null}
                          <div style="margin-top:0.35rem;">
                            <a
                              class="compare-remove-link"
                              rel="nofollow"
                              href={remaining ? `/compare?ids=${encodeURIComponent(remaining)}` : "/compare"}
                            >
                              Remove
                            </a>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">License Status</th>
                    {list.map((f) => (
                      <td>
                        <StatusBadge status={f.license_status} />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Facility Type</th>
                    {list.map((f) => (
                      <td>{formatFacilityTypeShort(f.facility_type)}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Licensed Beds</th>
                    {list.map((f) => (
                      <td>{f.capacity !== null ? `${f.capacity} beds` : "Unspecified"}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Medi-Cal ALW</th>
                    {list.map((f) => (
                      <td>
                        {f.accepts_alw_medi_cal ? (
                          <span class="badge badge-alw">Participating (DHCS)</span>
                        ) : (
                          "No"
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Type A Citations (Immediate Risk)</th>
                    {list.map((f) => {
                      const v = f.compliance_summary_reported.type_a_citations;
                      return <td class={v > 0 ? "metric-v-alert" : "compare-clean-cell"}>{v}</td>;
                    })}
                  </tr>
                  <tr>
                    <th scope="row">Type B Citations (Indirect Risk)</th>
                    {list.map((f) => (
                      <td>{f.compliance_summary_reported.type_b_citations}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Substantiated Complaints</th>
                    {list.map((f) => (
                      <td>
                        {f.compliance_summary_reported.substantiated_complaints} total (
                        {f.compliance_summary_3yr_complaints.substantiated_allegations} in trailing 3 yrs)
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Total CDSS Visits</th>
                    {list.map((f) => (
                      <td>{f.compliance_summary_reported.total_visits}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Last CDSS Visit</th>
                    {list.map((f) => (
                      <td class="mono">{f.compliance_summary_reported.last_visit_date ?? "None recorded"}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Location</th>
                    {list.map((f) => (
                      <td>
                        {[f.location.address, f.location.city, f.location.zip].filter(Boolean).join(", ")}
                        {f.location.county ? ` (${f.location.county} County)` : ""}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Phone</th>
                    {list.map((f) => (
                      <td class="mono">{f.phone ?? "Not listed"}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Paid Referral Rule (H&amp;S § 1569.47)</th>
                    {list.map((f) => (
                      <td>{f.can_route_paid_leads ? "Standard Eligible" : "Blocked (ALW or Non-Licensed)"}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Official Records</th>
                    {list.map((f) => (
                      <td>
                        <a href={`/facility/${f.cdss_facility_number}`}>Full dossier</a> &middot;{" "}
                        <a href={f.provenance.source_url} rel="noopener noreferrer" target="_blank">
                          CDSS record
                        </a>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {list.length > 0 ? raw(`<script>${copyScript}</script>`) : null}
    </>
  );
}
