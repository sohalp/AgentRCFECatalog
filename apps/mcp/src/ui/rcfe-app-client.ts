import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps/app-with-deps";

interface CanonicalFacilityLike {
  cdss_facility_number: string;
  name: string;
  license_status: string;
  facility_type: string;
  capacity: number | null;
  accepts_alw_medi_cal: boolean;
  licensee?: string | null;
  administrator?: string | null;
  phone?: string | null;
  location: {
    address?: string | null;
    city?: string | null;
    county?: string | null;
    state?: string | null;
    zip?: string | null;
  };
  compliance_summary_reported: {
    type_a_citations: number;
    type_b_citations: number;
    substantiated_complaints: number;
    last_visit_date?: string | null;
    total_visits?: number;
    plain_english_notes?: string[];
  };
  provenance: {
    source_url: string;
    last_verified_at?: string;
  };
}

interface SearchHitPayload {
  distance_miles: number | null;
  canonical_url: string;
  markdown_url: string;
  facility: CanonicalFacilityLike;
}

interface SearchPayload {
  kind?: "search_rcfes";
  total_matching: number;
  returned: number;
  search_center?: { label?: string } | null;
  results: SearchHitPayload[];
}

interface ProfilePayload {
  kind?: "get_facility_profile";
  canonical_url: string;
  status_warning?: string | null;
  facility: CanonicalFacilityLike;
  recent_inspections?: Array<{ visitDate: string; visitCategory: string }>;
  recent_complaints?: Array<{
    complaintDate?: string | null;
    substantiatedCount: number;
    typeACount: number;
    typeBCount: number;
  }>;
}

interface CompareRowPayload {
  cdss_facility_number: string;
  name: string;
  city?: string | null;
  county?: string | null;
  license_status: string;
  facility_type: string;
  capacity: number | null;
  accepts_alw_medi_cal: boolean;
  type_a_citations: number;
  type_b_citations: number;
  substantiated_complaints: number;
  last_visit_date?: string | null;
  canonical_url: string;
  source_url: string;
}

interface ComparePayload {
  kind?: "compare_rcfes";
  requested_ids: string[];
  missing_ids: string[];
  share_compare_url?: string;
  comparison_matrix: CompareRowPayload[];
}

type AnyPayload = SearchPayload | ProfilePayload | ComparePayload;

const root = document.getElementById("app") as HTMLElement;
const app = new App({ name: "California RCFE Catalog", version: "0.5.0" }, {});

let currentPayload: AnyPayload | null = null;
let previousSearchPayload: SearchPayload | null = null;
let filterZeroA = false;
let filterAlw = false;
let filterSmall = false;
const selectedCompare = new Set<string>();
let loadingText = "";
let canCallServerTools = false;
let canOpenLinks = false;

function esc(v: unknown): string {
  return String(v ?? "").replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[ch] ?? ch;
  });
}

function formatType(code: string): string {
  if (code === "RCFE_SMALL_BOARD_AND_CARE") return "Small Home (1–6)";
  if (code === "RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY") return "CCRC";
  return "Assisted Living (7+)";
}

function statusBadgeHtml(status: string): string {
  const cls =
    status === "Licensed"
      ? "badge badge-ok"
      : status === "Probation" || status === "Closed"
        ? "badge badge-danger"
        : "badge badge-warn";
  return `<span class="${cls}">${esc(status)}</span>`;
}

function openExternalUrl(url: string): void {
  if (!url) return;
  if (canOpenLinks) {
    app.openLink({ url }).catch(() => {
      window.open(url, "_blank", "noopener,noreferrer");
    });
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

function detectPayload(raw: unknown): AnyPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (Array.isArray(obj["results"])) return obj as unknown as SearchPayload;
  if (Array.isArray(obj["comparison_matrix"])) return obj as unknown as ComparePayload;
  if (obj["facility"] && typeof obj["facility"] === "object") return obj as unknown as ProfilePayload;
  return null;
}

function extractToolPayload(result: { structuredContent?: Record<string, unknown>; content?: Array<{ type: string; text?: string }> }): AnyPayload | null {
  if (result.structuredContent) {
    const parsed = detectPayload(result.structuredContent);
    if (parsed) return parsed;
  }
  const textPart = result.content?.find((c) => c.type === "text" && typeof c.text === "string");
  if (textPart?.text) {
    try {
      return detectPayload(JSON.parse(textPart.text));
    } catch {
      return null;
    }
  }
  return null;
}

function renderHeader(subtitle: string, showBack: boolean): string {
  return `<header class="hdr">
    <div class="hdr-left">
      <div class="seal" aria-hidden="true">CA</div>
      <div>
        <div class="title">California RCFE Catalog</div>
        <div class="sub">${esc(subtitle)}</div>
      </div>
    </div>
    <div class="hdr-actions">
      ${showBack ? `<button type="button" class="btn btn-sec" data-action="back">Back to results</button>` : ""}
      <span class="prov-tag">CDSS &amp; DHCS Public Data</span>
    </div>
  </header>`;
}

function renderSearch(data: SearchPayload): string {
  const filtered = data.results.filter((h) => {
    const f = h.facility;
    if (filterZeroA && f.compliance_summary_reported.type_a_citations > 0) return false;
    if (filterAlw && !f.accepts_alw_medi_cal) return false;
    if (filterSmall && f.facility_type !== "RCFE_SMALL_BOARD_AND_CARE") return false;
    return true;
  });

  const centerText = data.search_center?.label ? ` near ${data.search_center.label}` : "";
  const compareCount = selectedCompare.size;

  const cards =
    filtered.length === 0
      ? `<div class="empty">No displayed results match the quick filters above. Clear a filter chip to view all ${data.results.length} returned homes.</div>`
      : filtered
          .map((hit) => {
            const f = hit.facility;
            const c = f.compliance_summary_reported;
            const addr = [f.location.address, f.location.city, f.location.zip].filter(Boolean).join(", ");
            const isAlert = f.license_status === "Probation" || f.license_status === "Closed" || c.type_a_citations > 0;
            const isSelected = selectedCompare.has(f.cdss_facility_number);

            return `<article class="card ${f.license_status === "Probation" || f.license_status === "Closed" ? "card-alert" : ""}">
              <div class="card-top">
                <div class="card-main">
                  <button type="button" class="name-link" data-open-url="${esc(hit.canonical_url)}">${esc(f.name)}</button>
                  <div class="addr">${esc(addr)}${f.location.county ? ` · ${esc(f.location.county)} County` : ""}${f.phone ? ` · ${esc(f.phone)}` : ""}</div>
                </div>
                <div class="badges">
                  ${hit.distance_miles !== null ? `<span class="badge badge-dist tabular">${hit.distance_miles.toFixed(1)} mi</span>` : ""}
                  ${statusBadgeHtml(f.license_status)}
                  <span class="badge badge-neutral">${esc(formatType(f.facility_type))}</span>
                  ${f.accepts_alw_medi_cal ? `<span class="badge badge-alw">Medi-Cal ALW</span>` : ""}
                </div>
              </div>
              <div class="card-foot">
                <div class="metrics tabular">
                  <div><span class="mk">CDSS #</span><span class="mv mono">${esc(f.cdss_facility_number)}</span></div>
                  <div><span class="mk">Beds</span><span class="mv">${f.capacity !== null ? `${f.capacity}` : "N/A"}</span></div>
                  <div><span class="mk">Type A</span><span class="mv ${c.type_a_citations > 0 ? "bad" : "good"}">${c.type_a_citations === 0 ? "0 (Clean)" : c.type_a_citations}</span></div>
                  <div><span class="mk">Type B</span><span class="mv">${c.type_b_citations}</span></div>
                  <div><span class="mk">Last Visit</span><span class="mv">${esc(c.last_visit_date ?? "None")}</span></div>
                </div>
                <div class="row-acts">
                  ${canCallServerTools ? `<button type="button" class="btn btn-sec btn-xs" data-inspect-id="${esc(f.cdss_facility_number)}">Inspect</button>` : ""}
                  ${canCallServerTools ? `<button type="button" class="btn ${isSelected ? "btn-pri" : "btn-sec"} btn-xs" data-toggle-compare="${esc(f.cdss_facility_number)}">${isSelected ? "Selected" : "+ Compare"}</button>` : ""}
                  <button type="button" class="link-btn" data-open-url="${esc(f.provenance.source_url)}">CDSS Record ↗</button>
                </div>
              </div>
              ${isAlert && f.license_status === "Probation" ? `<div class="inline-warn">License on Probation — inspect official CDSS report before touring.</div>` : ""}
            </article>`;
          })
          .join("");

  return `${renderHeader(`Showing ${filtered.length} of ${data.total_matching.toLocaleString("en-US")} facilities${centerText}`, false)}
    <div class="toolbar">
      <div class="chips">
        <button type="button" class="chip ${filterZeroA ? "is-on" : ""}" data-filter="zeroA">Zero Type A</button>
        <button type="button" class="chip ${filterAlw ? "is-on" : ""}" data-filter="alw">Medi-Cal ALW</button>
        <button type="button" class="chip ${filterSmall ? "is-on" : ""}" data-filter="small">1–6 Bed Homes</button>
      </div>
      ${
        canCallServerTools && compareCount >= 2
          ? `<button type="button" class="btn btn-pri btn-xs" data-action="run-compare">Compare Selected (${compareCount})</button>`
          : canCallServerTools && compareCount === 1
            ? `<span class="hint">Select 1 more home to compare</span>`
            : ""
      }
    </div>
    <div class="list">${cards}</div>`;
}

function renderProfile(data: ProfilePayload): string {
  const f = data.facility;
  const c = f.compliance_summary_reported;
  const addr = [f.location.address, f.location.city, f.location.state, f.location.zip].filter(Boolean).join(", ");
  const notes = c.plain_english_notes ?? [];
  const visits = data.recent_inspections ?? [];

  return `${renderHeader(`CDSS Compliance Dossier #${f.cdss_facility_number}`, Boolean(previousSearchPayload))}
    ${data.status_warning ? `<div class="banner-alert" role="alert">${esc(data.status_warning)}</div>` : ""}
    <section class="panel">
      <div class="card-top">
        <div class="card-main">
          <h2 class="dossier-h">${esc(f.name)}</h2>
          <div class="addr">${esc(addr)}${f.location.county ? ` · ${esc(f.location.county)} County` : ""}${f.phone ? ` · ${esc(f.phone)}` : ""}</div>
          <div class="badges" style="margin-top:8px;">
            ${statusBadgeHtml(f.license_status)}
            <span class="badge badge-neutral">${esc(formatType(f.facility_type))}</span>
            ${f.capacity !== null ? `<span class="badge badge-neutral tabular">${f.capacity} Licensed Beds</span>` : ""}
            ${f.accepts_alw_medi_cal ? `<span class="badge badge-alw">Medi-Cal ALW</span>` : ""}
          </div>
        </div>
        <div class="row-acts">
          <button type="button" class="btn btn-pri btn-xs" data-open-url="${esc(f.provenance.source_url)}">Official CDSS Record ↗</button>
          <button type="button" class="btn btn-sec btn-xs" data-open-url="${esc(data.canonical_url)}">Full Web Dossier</button>
        </div>
      </div>

      <div class="kpi-strip tabular">
        <div><span class="mk">Type A Citations</span><span class="kpi-v ${c.type_a_citations > 0 ? "bad" : "good"}">${c.type_a_citations}</span></div>
        <div><span class="mk">Type B Citations</span><span class="kpi-v">${c.type_b_citations}</span></div>
        <div><span class="mk">Substantiated Complaints</span><span class="kpi-v">${c.substantiated_complaints}</span></div>
        <div><span class="mk">Last CDSS Visit</span><span class="kpi-v">${esc(c.last_visit_date ?? "None")}</span></div>
      </div>
    </section>

    <section class="panel">
      <h3 class="sec-h">Deterministic Title 22 Citation Notes</h3>
      ${
        notes.length === 0
          ? `<p class="muted">No Title 22 or Health &amp; Safety Code citation numbers reported in the current CDSS transparency window.</p>`
          : `<ul class="notes">${notes.slice(0, 8).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>`
      }
      ${
        visits.length > 0
          ? `<div class="visits-line"><strong>Recent CDSS visits:</strong> ${visits.slice(0, 5).map((v) => `<span class="mono">${esc(v.visitDate)}</span>`).join(" · ")}</div>`
          : ""
      }
    </section>`;
}

function renderCompare(data: ComparePayload): string {
  const rows = data.comparison_matrix;
  const ids = rows.map((r) => r.cdss_facility_number).join(",");
  const shareUrl = data.share_compare_url ?? `https://californiaresidentialcarefacility.com/compare?ids=${encodeURIComponent(ids)}`;

  return `${renderHeader(`Comparing ${rows.length} California RCFEs side by side`, Boolean(previousSearchPayload))}
    <div class="toolbar">
      <span class="hint">Deterministic comparison from daily CDSS &amp; DHCS records</span>
      <button type="button" class="btn btn-pri btn-xs" data-open-url="${esc(shareUrl)}">Open Shareable Web Matrix ↗</button>
    </div>
    <div class="table-wrap">
      <table class="cmp-table tabular">
        <thead>
          <tr>
            <th>Metric</th>
            ${rows
              .map(
                (r) => `<th>
                  <button type="button" class="name-link name-link-sm" data-open-url="${esc(r.canonical_url)}">${esc(r.name)}</button>
                  <div class="th-sub">${esc(r.city ?? "")}${r.county ? `, ${esc(r.county)}` : ""}</div>
                </th>`,
              )
              .join("")}
          </tr>
        </thead>
        <tbody>
          <tr><th>License Status</th>${rows.map((r) => `<td>${statusBadgeHtml(r.license_status)}</td>`).join("")}</tr>
          <tr><th>CDSS License #</th>${rows.map((r) => `<td class="mono">${esc(r.cdss_facility_number)}</td>`).join("")}</tr>
          <tr><th>Facility Size</th>${rows.map((r) => `<td>${r.capacity !== null ? `${r.capacity} beds` : "N/A"} · ${esc(formatType(r.facility_type))}</td>`).join("")}</tr>
          <tr><th>Medi-Cal ALW</th>${rows.map((r) => `<td>${r.accepts_alw_medi_cal ? `<span class="badge badge-alw">Yes (ALW)</span>` : "No"}</td>`).join("")}</tr>
          <tr><th>Type A Citations</th>${rows.map((r) => `<td class="${r.type_a_citations > 0 ? "bad" : "good"}"><strong>${r.type_a_citations === 0 ? "0 (Clean)" : r.type_a_citations}</strong></td>`).join("")}</tr>
          <tr><th>Type B Citations</th>${rows.map((r) => `<td>${r.type_b_citations}</td>`).join("")}</tr>
          <tr><th>Substantiated Complaints</th>${rows.map((r) => `<td>${r.substantiated_complaints}</td>`).join("")}</tr>
          <tr><th>Last CDSS Visit</th>${rows.map((r) => `<td class="mono">${esc(r.last_visit_date ?? "None")}</td>`).join("")}</tr>
          <tr><th>Official Record</th>${rows.map((r) => `<td><button type="button" class="link-btn" data-open-url="${esc(r.source_url)}">CDSS ↗</button></td>`).join("")}</tr>
        </tbody>
      </table>
    </div>`;
}

function render(): void {
  if (loadingText) {
    root.innerHTML = `${renderHeader(loadingText, false)}<div class="empty">Loading verified California CDSS records…</div>`;
    return;
  }
  if (!currentPayload) {
    root.innerHTML = `${renderHeader("Waiting for California RCFE tool output", false)}<div class="empty">Run a California senior care search, facility safety audit, or comparison to view interactive CDSS compliance records here.</div>`;
    return;
  }
  if ("results" in currentPayload) {
    root.innerHTML = renderSearch(currentPayload);
  } else if ("comparison_matrix" in currentPayload) {
    root.innerHTML = renderCompare(currentPayload);
  } else {
    root.innerHTML = renderProfile(currentPayload);
  }
}

root.addEventListener("click", async (ev) => {
  const target = (ev.target as HTMLElement | null)?.closest("button") as HTMLButtonElement | null;
  if (!target) return;

  const url = target.getAttribute("data-open-url");
  if (url) {
    openExternalUrl(url);
    return;
  }

  const filter = target.getAttribute("data-filter");
  if (filter) {
    if (filter === "zeroA") filterZeroA = !filterZeroA;
    if (filter === "alw") filterAlw = !filterAlw;
    if (filter === "small") filterSmall = !filterSmall;
    render();
    return;
  }

  const toggleId = target.getAttribute("data-toggle-compare");
  if (toggleId) {
    if (selectedCompare.has(toggleId)) selectedCompare.delete(toggleId);
    else if (selectedCompare.size < 5) selectedCompare.add(toggleId);
    render();
    return;
  }

  const action = target.getAttribute("data-action");
  if (action === "back" && previousSearchPayload) {
    currentPayload = previousSearchPayload;
    render();
    return;
  }

  if (action === "run-compare" && canCallServerTools && selectedCompare.size >= 2) {
    if (currentPayload && "results" in currentPayload) previousSearchPayload = currentPayload;
    loadingText = "Comparing selected California RCFEs…";
    render();
    try {
      const res = await app.callServerTool({
        name: "compare_rcfes",
        arguments: { cdss_facility_numbers: Array.from(selectedCompare) },
      });
      loadingText = "";
      const next = extractToolPayload(res as never);
      if (next) currentPayload = next;
    } catch {
      loadingText = "";
    }
    render();
    return;
  }

  const inspectId = target.getAttribute("data-inspect-id");
  if (inspectId && canCallServerTools) {
    if (currentPayload && "results" in currentPayload) previousSearchPayload = currentPayload;
    loadingText = `Loading CDSS dossier #${inspectId}…`;
    render();
    try {
      const res = await app.callServerTool({
        name: "get_facility_profile",
        arguments: { cdss_facility_number: inspectId },
      });
      loadingText = "";
      const next = extractToolPayload(res as never);
      if (next) currentPayload = next;
    } catch {
      loadingText = "";
    }
    render();
  }
});

// Register handlers BEFORE connect() per MCP Apps specification
app.ontoolinput = () => {
  loadingText = "Querying daily California CDSS & DHCS records…";
  render();
};

app.ontoolresult = (result) => {
  loadingText = "";
  const parsed = extractToolPayload(result as never);
  if (parsed) {
    currentPayload = parsed;
    if ("results" in parsed) {
      previousSearchPayload = parsed;
      selectedCompare.clear();
    }
  }
  render();
};

app.ontoolcancelled = () => {
  loadingText = "";
  render();
};

app.onhostcontextchanged = (ctx) => {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

async function boot(): Promise<void> {
  render();
  // Fallback for hosts that inject window.openai.toolOutput directly
  const openaiOutput = (window as unknown as { openai?: { toolOutput?: unknown } }).openai?.toolOutput;
  if (openaiOutput) {
    const parsed = detectPayload(openaiOutput);
    if (parsed) {
      currentPayload = parsed;
      render();
    }
  }

  try {
    await app.connect();
    const caps = app.getHostCapabilities();
    canCallServerTools = Boolean(caps?.serverTools);
    canOpenLinks = Boolean(caps?.openLinks);
    const ctx = app.getHostContext();
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    render();
  } catch {
    // Allow standalone preview outside an MCP host
  }
}

void boot();
