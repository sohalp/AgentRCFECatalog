import type { DetailedFacilityProfile, PeerBenchmarkStats } from "@rcfe/db";

interface BenchmarkMetricRow {
  label: string;
  facilityValue: number;
  median: number;
  p75: number;
  avg: number;
}

function classifyMetricStanding(
  value: number,
  median: number,
  p75: number,
): { label: string; color: string; pillClass: string } {
  if (value === 0) {
    return { label: "Zero reported", color: "#116638", pillClass: "viz-pill-good" };
  }
  if (value <= median) {
    return { label: "At/below median", color: "#046B99", pillClass: "viz-pill-good" };
  }
  if (value <= p75) {
    return { label: "Within top 75%", color: "#B45309", pillClass: "viz-pill-warn" };
  }
  return { label: "Above 75% of peers", color: "#9E1B1B", pillClass: "viz-pill-alert" };
}

export function FacilityPeerBenchmarkCard(props: {
  profile: DetailedFacilityProfile;
  benchmark: PeerBenchmarkStats;
}) {
  const { profile, benchmark } = props;
  if (benchmark.peerCount <= 0) return null;

  const c = profile.facility.compliance_summary_reported;
  const rows: BenchmarkMetricRow[] = [
    {
      label: "Type A Citations",
      facilityValue: c.type_a_citations,
      median: benchmark.medianTypeA,
      p75: benchmark.p75TypeA,
      avg: benchmark.avgTypeA,
    },
    {
      label: "Type B Citations",
      facilityValue: c.type_b_citations,
      median: benchmark.medianTypeB,
      p75: benchmark.p75TypeB,
      avg: benchmark.avgTypeB,
    },
    {
      label: "Substantiated Complaints",
      facilityValue: c.substantiated_complaints,
      median: benchmark.medianSubstantiated,
      p75: benchmark.p75Substantiated,
      avg: benchmark.avgSubstantiated,
    },
  ];

  const trackX = 184;
  const trackW = 296;
  const rowH = 58;
  const topPad = 24;
  const svgH = topPad + rows.length * rowH + 14;

  const ariaSummary = `Peer compliance comparison for ${profile.facility.name} against ${benchmark.peerCount.toLocaleString("en-US")} actively licensed peers in ${benchmark.scopeLabel}: Type A citations ${c.type_a_citations} vs peer median ${benchmark.medianTypeA} (75th percentile ${benchmark.p75TypeA}); Type B citations ${c.type_b_citations} vs peer median ${benchmark.medianTypeB} (75th percentile ${benchmark.p75TypeB}); Substantiated complaints ${c.substantiated_complaints} vs peer median ${benchmark.medianSubstantiated}.`;

  return (
    <section class="panel viz-panel" aria-labelledby="peer-benchmark-heading">
      <div class="viz-header">
        <div>
          <h2 id="peer-benchmark-heading">Peer Compliance Context</h2>
          <p class="viz-subtitle">
            Comparing this facility against{" "}
            <strong>
              {benchmark.peerCount.toLocaleString("en-US")} licensed peers
            </strong>{" "}
            in <strong>{benchmark.scopeLabel}</strong> ({benchmark.zeroTypeAPct}% have zero Type A citations).
          </p>
        </div>
        <span class="badge badge-neutral tabular">
          {benchmark.scopeType === "county" ? "Same-County Size Cohort" : "Statewide Size Cohort"}
        </span>
      </div>

      <figure class="viz-figure">
        <svg
          class="viz-svg-full"
          viewBox={`0 0 680 ${svgH}`}
          role="img"
          aria-label={ariaSummary}
        >
          <title>Peer Compliance Benchmark for {profile.facility.name}</title>
          <desc>{ariaSummary}</desc>

          <text x={trackX} y="14" class="svg-axis-note">
            0 (Cleanest)
          </text>
          <text x={trackX + trackW} y="14" text-anchor="end" class="svg-axis-note">
            Higher citation count &rarr;
          </text>

          {rows.map((r, idx) => {
            const y = topPad + idx * rowH;
            const cy = y + 22;
            const scaleMax = Math.max(r.facilityValue, r.p75 * 1.5, r.avg * 1.6, 4);
            const toX = (val: number) =>
              trackX + Math.min(trackW, Math.max(0, (val / scaleMax) * trackW));

            const medX = toX(r.median);
            const p75X = toX(r.p75);
            const avgX = toX(r.avg);
            const valX = toX(r.facilityValue);
            const standing = classifyMetricStanding(r.facilityValue, r.median, r.p75);

            return (
              <g>
                <text x="6" y={cy - 3} class="svg-row-label">
                  {r.label}
                </text>
                <text x="6" y={cy + 14} class="svg-cite-title">
                  Peer med {r.median} · p75 {r.p75} · avg {r.avg}
                </text>

                {/* Base track */}
                <rect x={trackX} y={cy - 6} width={trackW} height="12" rx="6" fill="#EEF3F6" />

                {/* 0 -> p75 typical peer band */}
                {p75X > trackX ? (
                  <rect
                    x={trackX}
                    y={cy - 6}
                    width={Math.max(2, p75X - trackX)}
                    height="12"
                    rx="6"
                    fill="#D6ECF4"
                  />
                ) : null}

                {/* Median tick */}
                <line
                  x1={medX}
                  y1={cy - 11}
                  x2={medX}
                  y2={cy + 11}
                  stroke="#046B99"
                  stroke-width="2"
                >
                  <title>Peer median: {r.median}</title>
                </line>

                {/* 75th percentile tick */}
                <line
                  x1={p75X}
                  y1={cy - 10}
                  x2={p75X}
                  y2={cy + 10}
                  stroke="#5A6570"
                  stroke-width="1.5"
                  stroke-dasharray="2 2"
                >
                  <title>Peer 75th percentile: {r.p75}</title>
                </line>

                {/* Peer average subtle diamond */}
                <polygon
                  points={`${avgX},${cy - 4.5} ${avgX + 4.5},${cy} ${avgX},${cy + 4.5} ${avgX - 4.5},${cy}`}
                  fill="#424B54"
                >
                  <title>Peer average: {r.avg}</title>
                </polygon>

                {/* Facility marker */}
                <circle
                  cx={valX}
                  cy={cy}
                  r="7.5"
                  fill={standing.color}
                  stroke="#FFFFFF"
                  stroke-width="2"
                >
                  <title>
                    {profile.facility.name}: {r.facilityValue} {r.label.toLowerCase()} ({standing.label})
                  </title>
                </circle>

                {/* Right-side summary readout */}
                <text x={trackX + trackW + 16} y={cy - 2} class="svg-cite-val">
                  This home: {r.facilityValue}
                </text>
                <text
                  x={trackX + trackW + 16}
                  y={cy + 14}
                  class="svg-standing-label"
                  fill={standing.color}
                >
                  {standing.label}
                </text>
              </g>
            );
          })}
        </svg>

        <div class="viz-legend tabular" aria-label="Peer benchmark legend">
          <span class="viz-legend-item">
            <span class="viz-dot-swatch" style="background:#116638"></span>
            This facility (colored by standing)
          </span>
          <span class="viz-legend-item">
            <span class="viz-swatch" style="background:#D6ECF4"></span>
            0 to 75th percentile peer range
          </span>
          <span class="viz-legend-item">
            <span class="viz-tick-swatch"></span>
            Peer median
          </span>
          <span class="viz-legend-item">
            <span class="viz-diamond-swatch" style="background:#424B54"></span>
            Peer average
          </span>
        </div>
      </figure>
    </section>
  );
}

interface TimelinePoint {
  dateStr: string;
  ts: number;
  lane: "visit" | "complaint";
  kind: "inspection" | "other_visit" | "severe_complaint" | "type_b_complaint" | "other_complaint";
  tooltip: string;
}

function parseIsoDateMs(dateStr: string | null | undefined): number | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return null;
  const ms = Date.parse(`${dateStr.slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(ms) ? ms : null;
}

function describeRecency(
  lastVisitDate: string | null,
  referenceIsoDate?: string | null,
): { text: string; badgeClass: string } {
  const visitMs = parseIsoDateMs(lastVisitDate);
  if (visitMs === null) {
    return { text: "No CDSS visit date recorded", badgeClass: "badge badge-warn" };
  }
  const refMs = parseIsoDateMs(referenceIsoDate) ?? Date.now();
  const diffDays = Math.max(0, Math.round((refMs - visitMs) / 86400000));
  const diffMonths = Math.round(diffDays / 30.4375);

  if (diffDays <= 45) {
    return {
      text: `Visited ${lastVisitDate} (${diffDays}d ago)`,
      badgeClass: "badge badge-licensed",
    };
  }
  if (diffMonths <= 12) {
    return {
      text: `Visited ${lastVisitDate} (${diffMonths} mo ago)`,
      badgeClass: "badge badge-licensed",
    };
  }
  if (diffMonths <= 24) {
    return {
      text: `Visited ${lastVisitDate} (${diffMonths} mo ago)`,
      badgeClass: "badge badge-warn",
    };
  }
  const years = (diffDays / 365.25).toFixed(1);
  return {
    text: `Last visited ${lastVisitDate} (${years} yrs ago)`,
    badgeClass: "badge badge-danger",
  };
}

export function FacilityInspectionTimeline(props: { profile: DetailedFacilityProfile }) {
  const { profile } = props;
  const f = profile.facility;
  const points: TimelinePoint[] = [];

  for (const insp of profile.recentInspections) {
    const ts = parseIsoDateMs(insp.visitDate);
    if (ts === null) continue;
    const isRoutine = insp.visitCategory === "inspection";
    const catLabel =
      insp.visitCategory === "inspection"
        ? "Evaluation / Inspection Visit"
        : insp.visitCategory === "other"
          ? "Other Licensing Visit"
          : "Complaint / Additional Visit";
    points.push({
      dateStr: insp.visitDate,
      ts,
      lane: "visit",
      kind: isRoutine ? "inspection" : "other_visit",
      tooltip: `${insp.visitDate} — ${catLabel}`,
    });
  }

  let undatedComplaintCount = 0;
  for (const cmp of profile.recentComplaints) {
    const ts = parseIsoDateMs(cmp.complaintDate);
    if (ts === null) {
      undatedComplaintCount += 1;
      continue;
    }
    const isSevere = cmp.typeACount > 0 || cmp.substantiatedCount > 0;
    const isTypeBOnly = !isSevere && cmp.typeBCount > 0;
    const kind: TimelinePoint["kind"] = isSevere
      ? "severe_complaint"
      : isTypeBOnly
        ? "type_b_complaint"
        : "other_complaint";
    points.push({
      dateStr: cmp.complaintDate!,
      ts,
      lane: "complaint",
      kind,
      tooltip: `${cmp.complaintDate} — Complaint: ${cmp.substantiatedCount} substantiated, ${cmp.typeACount} Type A, ${cmp.typeBCount} Type B`,
    });
  }

  const recency = describeRecency(
    f.compliance_summary_reported.last_visit_date,
    f.provenance.last_verified_at,
  );

  if (points.length === 0) {
    return (
      <section class="panel viz-panel" aria-labelledby="timeline-heading">
        <div class="viz-header">
          <div>
            <h2 id="timeline-heading">CDSS Inspection &amp; Complaint Timeline</h2>
            <p class="viz-subtitle">
              No dated inspection visits or complaint investigations are reported in the current CDSS transparency
              window for this facility.
            </p>
          </div>
          <span class={`${recency.badgeClass} tabular`}>{recency.text}</span>
        </div>
      </section>
    );
  }

  points.sort((a, b) => a.ts - b.ts);

  const minEventYear = new Date(points[0]!.ts).getUTCFullYear();
  const maxEventYear = new Date(points[points.length - 1]!.ts).getUTCFullYear();
  const refMs = parseIsoDateMs(f.provenance.last_verified_at) ?? Date.now();
  const refYear = Math.max(maxEventYear, new Date(refMs).getUTCFullYear());
  const startYear = Math.min(minEventYear, refYear - 1);
  const startMs = Date.UTC(startYear, 0, 1);
  const endMs = Math.max(Date.UTC(refYear, 11, 31), points[points.length - 1]!.ts);
  const spanMs = Math.max(endMs - startMs, 86400000);

  const leftPad = 128;
  const rightPad = 24;
  const plotW = 680 - leftPad - rightPad;
  const visitY = 48;
  const complaintY = 104;
  const axisY = 138;

  const toX = (ts: number) => leftPad + ((ts - startMs) / spanMs) * plotW;

  // Build evenly spaced year ticks
  const yearCount = refYear - startYear + 1;
  const yearStep = yearCount > 7 ? Math.ceil(yearCount / 6) : 1;
  const yearTicks: number[] = [];
  for (let y = startYear; y <= refYear; y += yearStep) {
    yearTicks.push(y);
  }
  if (yearTicks[yearTicks.length - 1] !== refYear) {
    yearTicks.push(refYear);
  }

  // Slight vertical offset when multiple markers in the same lane share nearly identical dates
  const seenBuckets = new Map<string, number>();
  const plotted = points.map((pt) => {
    const x = toX(pt.ts);
    const bucketKey = `${pt.lane}:${Math.round(x / 6)}`;
    const seen = seenBuckets.get(bucketKey) ?? 0;
    seenBuckets.set(bucketKey, seen + 1);
    const baseY = pt.lane === "visit" ? visitY : complaintY;
    const jitterY = seen === 0 ? 0 : seen % 2 === 1 ? -8 : 8;
    return { ...pt, x, y: baseY + jitterY };
  });

  const visitCount = points.filter((p) => p.lane === "visit").length;
  const severeCount = points.filter((p) => p.kind === "severe_complaint").length;
  const ariaLabel = `Chronological CDSS timeline for ${f.name} from ${startYear} to ${refYear}: ${visitCount} dated licensing visits and ${points.length - visitCount} dated complaint records (${severeCount} with substantiated allegations or Type A citations). ${recency.text}.`;

  return (
    <section class="panel viz-panel" aria-labelledby="timeline-heading">
      <div class="viz-header">
        <div>
          <h2 id="timeline-heading">CDSS Inspection &amp; Complaint Timeline</h2>
          <p class="viz-subtitle">
            Visual history of recent CDSS visits and complaint outcomes ({startYear}–{refYear}) so you can spot
            clusters, gaps, or recent improvements at a glance.
          </p>
        </div>
        <span class={`${recency.badgeClass} tabular`}>{recency.text}</span>
      </div>

      <figure class="viz-figure">
        <svg class="viz-svg-full" viewBox="0 0 680 164" role="img" aria-label={ariaLabel}>
          <title>CDSS Inspection and Complaint Timeline for {f.name}</title>
          <desc>{ariaLabel}</desc>

          {/* Year gridlines & axis labels */}
          {yearTicks.map((yr) => {
            const x = toX(Date.UTC(yr, 0, 1));
            return (
              <g>
                <line
                  x1={x}
                  y1="18"
                  x2={x}
                  y2={axisY}
                  stroke="#D4D9DE"
                  stroke-width="1"
                  stroke-dasharray="3 3"
                />
                <text x={x} y={axisY + 17} text-anchor="middle" class="svg-axis-year">
                  {yr}
                </text>
              </g>
            );
          })}

          {/* Lane tracks */}
          <text x="6" y={visitY + 4} class="svg-row-label">
            CDSS Visits
          </text>
          <line x1={leftPad} y1={visitY} x2={leftPad + plotW} y2={visitY} stroke="#9EB5C0" stroke-width="1.5" />

          <text x="6" y={complaintY + 4} class="svg-row-label">
            Complaints
          </text>
          <line
            x1={leftPad}
            y1={complaintY}
            x2={leftPad + plotW}
            y2={complaintY}
            stroke="#9EB5C0"
            stroke-width="1.5"
          />

          {/* Event markers */}
          {plotted.map((pt) => {
            if (pt.kind === "inspection") {
              return (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="5.5"
                  fill="#046B99"
                  stroke="#FFFFFF"
                  stroke-width="1.5"
                >
                  <title>{pt.tooltip}</title>
                </circle>
              );
            }
            if (pt.kind === "other_visit") {
              return (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="4.8"
                  fill="#FFFFFF"
                  stroke="#B45309"
                  stroke-width="2"
                >
                  <title>{pt.tooltip}</title>
                </circle>
              );
            }
            if (pt.kind === "severe_complaint") {
              return (
                <polygon
                  points={`${pt.x},${pt.y - 7} ${pt.x + 7},${pt.y} ${pt.x},${pt.y + 7} ${pt.x - 7},${pt.y}`}
                  fill="#9E1B1B"
                  stroke="#FFFFFF"
                  stroke-width="1.2"
                >
                  <title>{pt.tooltip}</title>
                </polygon>
              );
            }
            if (pt.kind === "type_b_complaint") {
              return (
                <rect
                  x={pt.x - 4.5}
                  y={pt.y - 4.5}
                  width="9"
                  height="9"
                  fill="#D97706"
                  stroke="#FFFFFF"
                  stroke-width="1.2"
                >
                  <title>{pt.tooltip}</title>
                </rect>
              );
            }
            return (
              <circle
                cx={pt.x}
                cy={pt.y}
                r="4.2"
                fill="#FFFFFF"
                stroke="#5A6570"
                stroke-width="1.8"
              >
                <title>{pt.tooltip}</title>
              </circle>
            );
          })}
        </svg>

        <div class="viz-legend tabular" aria-label="Timeline symbol legend">
          <span class="viz-legend-item">
            <span class="viz-dot-swatch" style="background:#046B99"></span>
            Evaluation / Inspection
          </span>
          <span class="viz-legend-item">
            <span class="viz-ring-swatch" style="border-color:#B45309"></span>
            Complaint / Other Visit
          </span>
          <span class="viz-legend-item">
            <span class="viz-diamond-swatch" style="background:#9E1B1B"></span>
            Substantiated / Type A Complaint
          </span>
          <span class="viz-legend-item">
            <span class="viz-swatch" style="background:#D97706"></span>
            Type B Only Complaint
          </span>
          <span class="viz-legend-item">
            <span class="viz-ring-swatch" style="border-color:#5A6570"></span>
            Unsubstantiated / Inconclusive
          </span>
        </div>

        {undatedComplaintCount > 0 ? (
          <p class="viz-card-note" style="margin-top:0.5rem;">
            Note: {undatedComplaintCount} additional undated complaint record
            {undatedComplaintCount === 1 ? " is" : "s are"} listed in the Complaint Investigation Log below.
          </p>
        ) : null}
      </figure>
    </section>
  );
}
