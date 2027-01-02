import type { ChangeFeedEventFilter, FacilityChangeFeedItem, FacilityChangeFeedResult } from "@rcfe/db";
import type { CountyDirectoryEntry } from "../repository.js";
import { countyToSlug } from "../repository.js";

function eventBadge(item: FacilityChangeFeedItem): { label: string; cls: string } {
  if (item.eventType === "status_changed") {
    if (item.newValue === "Probation" || item.newValue === "Closed") {
      return { label: `Status: ${item.newValue}`, cls: "badge-probation" };
    }
    if (item.newValue === "Licensed") {
      return { label: "Newly Licensed", cls: "badge-licensed" };
    }
    return { label: "Status Changed", cls: "badge-neutral" };
  }
  if (item.eventType === "citations_changed") {
    if (item.typeADelta !== null && item.typeADelta > 0) {
      return { label: `+${item.typeADelta} Type A Citation${item.typeADelta > 1 ? "s" : ""}`, cls: "badge-probation" };
    }
    if (item.typeBDelta !== null && item.typeBDelta > 0) {
      return { label: `+${item.typeBDelta} Type B Citation${item.typeBDelta > 1 ? "s" : ""}`, cls: "badge-neutral" };
    }
    return { label: "Citations Updated", cls: "badge-neutral" };
  }
  if (item.eventType === "administrator_changed") {
    return { label: "Administrator Change", cls: "badge-neutral" };
  }
  if (item.eventType === "capacity_changed") {
    return { label: "Bed Capacity Change", cls: "badge-neutral" };
  }
  if (item.eventType === "alw_changed") {
    return {
      label: item.newValue === "true" ? "Joined Medi-Cal ALW" : "Left Medi-Cal ALW",
      cls: item.newValue === "true" ? "badge-alw" : "badge-neutral",
    };
  }
  if (item.eventType === "facility_added") {
    return { label: "New CDSS Record", cls: "badge-licensed" };
  }
  if (item.eventType === "clinical_clearance_changed") {
    return { label: "Clinical Clearances", cls: "badge-licensed" };
  }
  return { label: item.eventType, cls: "badge-neutral" };
}

function describeChange(item: FacilityChangeFeedItem): string {
  if (item.eventType === "citations_changed") {
    const parts: string[] = [];
    if (item.typeADelta !== null && item.typeADelta !== 0) {
      parts.push(`Type A ${item.typeADelta > 0 ? `+${item.typeADelta}` : item.typeADelta}`);
    }
    if (item.typeBDelta !== null && item.typeBDelta !== 0) {
      parts.push(`Type B ${item.typeBDelta > 0 ? `+${item.typeBDelta}` : item.typeBDelta}`);
    }
    const delta = parts.length > 0 ? ` (${parts.join(", ")})` : "";
    return `${item.oldValue ?? "—"} → ${item.newValue ?? "—"}${delta}`;
  }
  if (item.eventType === "alw_changed") {
    return item.newValue === "true"
      ? "Added to DHCS Medi-Cal Assisted Living Waiver (ALW) roster"
      : "Removed from DHCS Medi-Cal ALW roster";
  }
  if (item.eventType === "facility_added") {
    return `Added to CDSS transparency dataset (${item.newValue ?? item.licenseStatus})`;
  }
  if (item.eventType === "capacity_changed") {
    return `Licensed beds: ${item.oldValue ?? "?"} → ${item.newValue ?? "?"}`;
  }
  return `${item.oldValue ?? "None"} → ${item.newValue ?? "None"}`;
}

const FILTER_TABS: ReadonlyArray<{ key: ChangeFeedEventFilter; label: string }> = [
  { key: "all", label: "All Events" },
  { key: "type_a_increase", label: "New Type A Citations" },
  { key: "status_changed", label: "Status / Probation / Closures" },
  { key: "administrator_changed", label: "Administrator Changes" },
  { key: "facility_added", label: "New Facilities" },
  { key: "capacity_changed", label: "Capacity Changes" },
  { key: "alw_changed", label: "Medi-Cal ALW" },
  { key: "clinical_clearance_changed", label: "Clinical Clearances" },
];

function buildFilterUrl(params: {
  county?: string | null;
  event?: ChangeFeedEventFilter;
  days?: number;
}): string {
  const qs = new URLSearchParams();
  if (params.county) qs.set("county", params.county);
  if (params.event && params.event !== "all") qs.set("event", params.event);
  if (params.days && params.days !== 30) qs.set("days", String(params.days));
  const s = qs.toString();
  return s ? `/changes?${s}` : "/changes";
}

export function ChangesPage(props: {
  feed: FacilityChangeFeedResult;
  counties: ReadonlyArray<CountyDirectoryEntry>;
}) {
  const { feed, counties } = props;
  const t = feed.totals;
  const mdParams = new URLSearchParams();
  if (feed.county) mdParams.set("county", feed.county);
  if (feed.eventFilter !== "all") mdParams.set("event", feed.eventFilter);
  if (feed.days !== 30) mdParams.set("days", String(feed.days));
  const qs = mdParams.toString();
  const mdUrl = qs ? `/changes.md?${qs}` : "/changes.md";
  const apiUrl = qs ? `/api/v1/changes?${qs}` : "/api/v1/changes";

  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <span>Regulatory &amp; Enforcement Changes</span>
      </nav>

      <div class="facility-card-top" style="margin-bottom:1.25rem;">
        <div>
          <h1>California RCFE Licensing &amp; Enforcement Activity</h1>
          <p class="lead" style="margin-bottom:0.5rem;">
            Daily automated diff of official California CDSS and DHCS records tracking new Type A safety citations,
            license status transitions (Probation, Closures, newly Licensed), administrator turnover, and Medi-Cal ALW
            updates across the last <strong>{feed.days} days</strong>
            {feed.county ? ` in ${feed.county} County` : " statewide"}.
          </p>
        </div>
        <div class="actions-row">
          <a class="btn-secondary" href={mdUrl}>
            Markdown (.md)
          </a>
          <a class="btn-secondary" href={apiUrl}>
            JSON Feed
          </a>
          <a class="btn-secondary" href="/sources">
            Sources &amp; Audit
          </a>
        </div>
      </div>

      <section class="stats-strip tabular" aria-label="Summary of detected regulatory changes">
        <div class="stat-box">
          <span class="stat-label">New Type A Citation Jumps</span>
          <span class={t.typeAIncreases > 0 ? "stat-value metric-v-alert" : "stat-value"}>
            {t.typeAIncreases.toLocaleString("en-US")}
          </span>
          <span class="stat-note">Immediate safety risk increases</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">License Status Changes</span>
          <span class="stat-value">{t.statusChanged.toLocaleString("en-US")}</span>
          <span class="stat-note">Licensed, Probation, Closed</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Administrator Turnover</span>
          <span class="stat-value">{t.administratorChanged.toLocaleString("en-US")}</span>
          <span class="stat-note">Leadership changes detected</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">New Facilities Logged</span>
          <span class="stat-value">{t.facilityAdded.toLocaleString("en-US")}</span>
          <span class="stat-note">Total events: {t.totalEvents.toLocaleString("en-US")}</span>
        </div>
      </section>

      <section class="panel" aria-label="Filter regulatory changes">
        <form method="get" action="/changes" class="search-grid" style="align-items:end;margin-bottom:0.85rem;">
          <div class="field">
            <label for="changes-county">California County</label>
            <select id="changes-county" name="county">
              <option value="">All 58 California Counties</option>
              {counties.map((c) => (
                <option value={c.county} selected={feed.county === c.county}>
                  {c.county} ({c.licensed.toLocaleString("en-US")} licensed)
                </option>
              ))}
            </select>
          </div>
          <div class="field">
            <label for="changes-event">Event Category</label>
            <select id="changes-event" name="event">
              {FILTER_TABS.map((tab) => (
                <option value={tab.key} selected={feed.eventFilter === tab.key}>
                  {tab.label}
                </option>
              ))}
            </select>
          </div>
          <div class="field">
            <label for="changes-days">Lookback Window</label>
            <select id="changes-days" name="days">
              <option value="7" selected={feed.days === 7}>
                Last 7 days
              </option>
              <option value="30" selected={feed.days === 30}>
                Last 30 days
              </option>
              <option value="90" selected={feed.days === 90}>
                Last 90 days
              </option>
            </select>
          </div>
          <div class="field">
            <button type="submit" class="btn-primary" style="width:100%;">
              Apply Filters
            </button>
          </div>
        </form>

        <div class="presets" style="margin-top:0;">
          {FILTER_TABS.slice(0, 6).map((tab) => (
            <a
              class={feed.eventFilter === tab.key ? "preset-pill is-active" : "preset-pill"}
              href={buildFilterUrl({ county: feed.county, event: tab.key, days: feed.days })}
            >
              {tab.label}
            </a>
          ))}
        </div>
      </section>

      <section class="panel" aria-labelledby="changes-list-heading">
        <div class="viz-header" style="margin-bottom:0.85rem;">
          <div>
            <h2 id="changes-list-heading" style="margin:0;">
              Detected Events ({feed.events.length.toLocaleString("en-US")} shown)
            </h2>
            <p class="viz-subtitle" style="margin:0.2rem 0 0;">
              Every event links directly to both the facility dossier and its official California CDSS source record.
            </p>
          </div>
        </div>

        {feed.events.length === 0 ? (
          <p style="margin:0;color:var(--ink-secondary);">
            No regulatory change events matched these filters in the last {feed.days} days. Try widening the lookback
            window or selecting all counties.
          </p>
        ) : (
          <div class="data-table-wrap">
            <table class="data-table tabular">
              <thead>
                <tr>
                  <th>Detected</th>
                  <th>Facility</th>
                  <th>Location</th>
                  <th>Event</th>
                  <th>Observed Diff</th>
                </tr>
              </thead>
              <tbody>
                {feed.events.map((ev) => {
                  const badge = eventBadge(ev);
                  return (
                    <tr>
                      <td class="mono nowrap">{ev.detectedAt.slice(0, 10)}</td>
                      <td>
                        <a href={`/facility/${ev.cdssFacilityNumber}`} style="font-weight:700;">
                          {ev.facilityName}
                        </a>
                        <div class="mono" style="font-size:0.75rem;color:var(--ink-muted);">
                          CDSS #{ev.cdssFacilityNumber} · {ev.licenseStatus}
                          {ev.capacity !== null ? ` · ${ev.capacity} beds` : ""}
                        </div>
                      </td>
                      <td>
                        {ev.city ? `${ev.city}, ` : ""}
                        {ev.county ? (
                          <a href={`/county/${countyToSlug(ev.county)}`}>{ev.county}</a>
                        ) : (
                          "CA"
                        )}
                      </td>
                      <td>
                        <span class={`badge ${badge.cls}`}>{badge.label}</span>
                      </td>
                      <td class="mono" style="font-size:0.8rem;">
                        {describeChange(ev)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section class="panel" aria-labelledby="changes-pro-heading" style="margin-top:1.25rem;">
        <div class="viz-header" style="align-items:center;gap:1rem;">
          <div>
            <h2 id="changes-pro-heading" style="margin:0;">
              Need 90-Day Exports, Multi-Home Licensee Audits, or MCP Pro Access?
            </h2>
            <p class="viz-subtitle" style="margin:0.25rem 0 0;">
              Built for elder-law attorneys, senior-housing investors, discharge planners, and care vendors. Pure
              regulatory data licensing — consumer searches and Medi-Cal ALW directories remain 100% free.
            </p>
          </div>
          <a class="btn-primary" href="/pro-access?source=changes" rel="nofollow" style="white-space:nowrap;">
            Request B2B Pro Access
          </a>
        </div>
      </section>
    </>
  );
}
