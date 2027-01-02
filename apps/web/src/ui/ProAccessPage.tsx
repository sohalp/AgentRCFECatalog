import type { ProAccessChannel, ProAccessRole, ProAccessWtpBand } from "@rcfe/db/queries";

export interface ProAccessFormValues {
  contact_name: string;
  email: string;
  organization: string;
  role: ProAccessRole;
  preferred_channel: ProAccessChannel;
  wtp_band: ProAccessWtpBand;
  source: string;
  source_tool: string;
  use_case_notes: string;
}

export interface ProAccessPageProps {
  values?: Partial<ProAccessFormValues>;
  errorMessage?: string;
  submitted?: {
    status: "created" | "duplicate" | "honeypot";
    referenceId?: number;
  };
}

const ROLE_OPTIONS: ReadonlyArray<{ value: ProAccessRole; label: string }> = [
  { value: "vendor", label: "Senior Care Vendor (Pharmacy, Staffing, EHR, Insurance, Hospice)" },
  { value: "elder_law", label: "Elder-Law Attorney / Compliance / Risk Underwriter" },
  { value: "investor", label: "Senior Housing Investor / Broker / Developer" },
  { value: "discharge_planner", label: "Hospital Discharge Planner / Case Manager" },
  { value: "placement_agency", label: "Senior Placement Advisor / Care Manager" },
  { value: "operator", label: "RCFE Operator / Multi-Home Administrator" },
  { value: "other", label: "Researcher / Other Organization" },
];

const CHANNEL_OPTIONS: ReadonlyArray<{ value: ProAccessChannel; label: string }> = [
  { value: "mcp", label: "Remote MCP Server (Claude / ChatGPT / Cursor Pro workspace)" },
  { value: "rest_api", label: "Metered REST API / JSON Feed" },
  { value: "csv_email_digest", label: "Scheduled CSV Exports & Weekly Email Alerts" },
];

const WTP_OPTIONS: ReadonlyArray<{ value: ProAccessWtpBand; label: string }> = [
  { value: "pay_per_export", label: "Pay-as-you-go credit packs (e.g. $29 per export / batch)" },
  { value: "under_49", label: "Under $49 / month" },
  { value: "49_149", label: "$49 – $149 / month" },
  { value: "150_plus", label: "$150+ / month (multi-seat / bulk API)" },
];

export function ProAccessPage(props: ProAccessPageProps) {
  const vals = props.values ?? {};
  const source = vals.source?.trim() || "direct";
  const sourceTool = vals.source_tool?.trim() || "";

  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a>
        {" / "}
        <a href="/changes">Regulatory Feed</a>
        {" / "}
        <span>Pro B2B Intelligence Access</span>
      </nav>

      <h1>California RCFE B2B Intelligence — Early Access</h1>
      <p class="lead">
        Consumer search, facility safety dossiers, side-by-side comparisons, and Medi-Cal ALW lookups remain{" "}
        <strong>100% free forever</strong>. Pro workspaces unlock full multi-county exports, 90-day CDSS change feeds,
        and complete multi-home licensee audits over MCP, REST API, or CSV digests.
      </p>

      <div class="dossier-grid">
        <div>
          {props.submitted ? (
            <section class="panel" aria-labelledby="pro-confirmed-heading">
              <div class="alert-banner alert-banner-ok" role="status">
                {props.submitted.status === "duplicate"
                  ? "We already have an early-access request on file for this email address."
                  : "Pro early-access request received — we will follow up directly."}
              </div>
              <h2 id="pro-confirmed-heading">What Happens Next</h2>
              <p>
                Thank you for requesting B2B Pro Intelligence access
                {props.submitted.referenceId ? (
                  <>
                    {" "}
                    &middot; Reference <span class="mono">#{props.submitted.referenceId}</span>
                  </>
                ) : null}
                . We are onboarding early design partners with direct MCP / API workspace access and custom county
                feeds.
              </p>
              <ol class="claim-steps">
                <li>
                  <strong>Direct onboarding:</strong> We review your requested counties and workflow and reply by email
                  with pilot credentials or a sample dataset.
                </li>
                <li>
                  <strong>Zero referral-fee lock-in:</strong> B2B intelligence is pure regulatory data licensing—never
                  per-resident placement commissions and fully compliant with CA H&amp;S Code &sect; 1569.47.
                </li>
                <li>
                  <strong>Keep using the free preview today:</strong> All 7 MCP tools at{" "}
                  <span class="mono">https://californiaresidentialcarefacility.com/mcp</span> remain live right now.
                </li>
              </ol>
              <div class="actions-row" style="margin-top:1.25rem;">
                <a class="btn-primary" href="/changes">
                  View Live Regulatory Feed
                </a>
                <a class="btn-secondary" href="/insights">
                  Explore 58-County Data Atlas
                </a>
              </div>
            </section>
          ) : (
            <section class="panel" aria-labelledby="pro-form-heading">
              <h2 id="pro-form-heading">Request Early Pro Workspace Access</h2>

              {sourceTool ? (
                <div class="alert-banner alert-banner-ok" role="status">
                  Triggered from MCP tool <span class="mono">{sourceTool}</span> — tell us what volume or lookback you
                  need unlocked.
                </div>
              ) : null}

              {props.errorMessage ? (
                <div class="alert-banner" role="alert">
                  {props.errorMessage}
                </div>
              ) : null}

              <form method="post" action="/pro-access" class="claim-form" novalidate={false}>
                <div class="claim-hp" aria-hidden="true">
                  <label for="website_url">Leave this field blank</label>
                  <input id="website_url" name="website_url" type="text" tabindex={-1} autocomplete="off" />
                </div>

                <input type="hidden" name="source" value={source} />
                <input type="hidden" name="source_tool" value={sourceTool} />

                <div class="claim-grid">
                  <div class="field">
                    <label for="pro-contact-name">Your Full Name *</label>
                    <input
                      id="pro-contact-name"
                      name="contact_name"
                      type="text"
                      required
                      maxlength={120}
                      placeholder="Alex Rivera"
                      value={vals.contact_name ?? ""}
                    />
                  </div>

                  <div class="field">
                    <label for="pro-email">Work Email *</label>
                    <input
                      id="pro-email"
                      name="email"
                      type="email"
                      required
                      maxlength={160}
                      placeholder="alex@organization.com"
                      value={vals.email ?? ""}
                    />
                  </div>

                  <div class="field">
                    <label for="pro-org">Organization / Firm (optional)</label>
                    <input
                      id="pro-org"
                      name="organization"
                      type="text"
                      maxlength={160}
                      placeholder="Pacific Elder Law LLP"
                      value={vals.organization ?? ""}
                    />
                  </div>

                  <div class="field">
                    <label for="pro-role">Primary Role *</label>
                    <select id="pro-role" name="role" required>
                      {ROLE_OPTIONS.map((opt) => (
                        <option value={opt.value} selected={(vals.role ?? "vendor") === opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div class="field">
                    <label for="pro-channel">Preferred Delivery Channel *</label>
                    <select id="pro-channel" name="preferred_channel" required>
                      {CHANNEL_OPTIONS.map((opt) => (
                        <option value={opt.value} selected={(vals.preferred_channel ?? "mcp") === opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div class="field">
                    <label for="pro-wtp">Expected Budget / Pricing Preference *</label>
                    <select id="pro-wtp" name="wtp_band" required>
                      {WTP_OPTIONS.map((opt) => (
                        <option value={opt.value} selected={(vals.wtp_band ?? "49_149") === opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div class="field" style="margin-top:0.85rem;">
                  <label for="pro-notes">Target Counties, Workflows, or Fields Needed (optional)</label>
                  <textarea
                    id="pro-notes"
                    name="use_case_notes"
                    rows={4}
                    maxlength={1000}
                    placeholder="e.g., Weekly alert of Pending -> Licensed openings across Sacramento/Placer/Bay Area with administrator names, or full multi-home licensee citation rollups."
                  >
                    {vals.use_case_notes ?? ""}
                  </textarea>
                </div>

                <div class="actions-row" style="margin-top:1rem;">
                  <button type="submit" class="btn-primary">
                    Request Pro Early Access
                  </button>
                  <a class="btn-secondary" href="/changes">
                    Cancel
                  </a>
                </div>
              </form>
            </section>
          )}
        </div>

        <aside>
          <section class="panel" aria-labelledby="pro-includes-heading">
            <h2 id="pro-includes-heading">What Pro Unlocks</h2>
            <ul class="claim-steps" style="padding-left:1.1rem;">
              <li>
                <strong>90-Day CDSS Change Feed (<span class="mono">query_regulatory_changes</span>):</strong> Up to
                100 events per call (vs. 5 in preview), Pending &rarr; Licensed alerts, Type A citation spikes, and
                administrator/licensee contact fields.
              </li>
              <li>
                <strong>Full Licensee Audits (<span class="mono">analyze_operator_portfolio</span>):</strong> Up to 100
                sister homes per parent organization with probation alerts, Type A/B rollups, and multi-county footprint.
              </li>
              <li>
                <strong>All 58 California Counties (<span class="mono">analyze_county_market</span>):</strong> Full
                ranking by beds per 1,000 seniors 75+, median income, Pending pipeline, and Medi-Cal ALW saturation.
              </li>
            </ul>
            <p class="hint" style="margin-bottom:0;">
              Synced daily from official California CDSS CCLD, DHCS Medi-Cal ALW, HCAI, and US Census datasets.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
