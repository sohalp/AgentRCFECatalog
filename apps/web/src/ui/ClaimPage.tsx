import type { ClaimSubmitterRole, DetailedFacilityProfile } from "@rcfe/db/queries";
import { countyToSlug } from "../repository.js";
import { StatusBadge } from "./HomePage.js";

export interface ClaimFormValues {
  contact_name: string;
  role: ClaimSubmitterRole;
  email: string;
  phone: string;
  open_beds: string;
  monthly_rate_range: string;
  notes: string;
  attestation: boolean;
}

export interface ClaimPageProps {
  profile: DetailedFacilityProfile;
  values?: Partial<ClaimFormValues>;
  errorMessage?: string;
  submitted?: {
    status: "created" | "duplicate" | "honeypot";
    referenceId?: number;
  };
}

const ROLE_OPTIONS: ReadonlyArray<{ value: ClaimSubmitterRole; label: string }> = [
  { value: "owner", label: "Owner / Licensee" },
  { value: "administrator", label: "RCFE Administrator" },
  { value: "marketing_admissions", label: "Admissions / Marketing Director" },
  { value: "authorized_representative", label: "Authorized Representative" },
];

export function ClaimPage(props: ClaimPageProps) {
  const f = props.profile.facility;
  const fullAddr = [f.location.address, f.location.city, f.location.state, f.location.zip]
    .filter(Boolean)
    .join(", ");
  const isClosed = f.license_status === "Closed";
  const isProbation = f.license_status === "Probation";
  const vals = props.values ?? {};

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
        <a href={`/facility/${f.cdss_facility_number}`}>{f.name}</a>
        {" / "}
        <span>Claim Listing</span>
      </nav>

      <h1>Claim Listing: {f.name}</h1>
      <p class="lead">
        Free Founding Operator access — <strong>$0 move-in referral commission</strong>. Publish live open beds,
        room pricing, and specialty care capabilities directly to California families and AI assistants while keeping
        official CDSS inspection records transparent.
      </p>

      <div class="dossier-grid">
        <div>
          {isClosed ? (
            <section class="panel" aria-labelledby="closed-claim-heading">
              <h2 id="closed-claim-heading">Archived Closed Facility</h2>
              <p>
                California CDSS currently lists <strong>{f.name}</strong> (<span class="mono">#{f.cdss_facility_number}</span>)
                as <strong>Closed</strong>
                {f.closed_date ? ` (closed ${f.closed_date})` : ""}. Closed facilities are retained for public
                historical safety records and cannot publish active open-bed listings.
              </p>
              <p style="margin-bottom:0;">
                If this home has reopened under a new CDSS license number, search the{" "}
                <a href="/">active directory</a> to claim the new license profile, or{" "}
                <a href={`/facility/${f.cdss_facility_number}`}>return to the facility record</a>.
              </p>
            </section>
          ) : props.submitted ? (
            <section class="panel" aria-labelledby="claim-confirmed-heading">
              <div class="alert-banner alert-banner-ok" role="status">
                {props.submitted.status === "duplicate"
                  ? "We already have a pending claim request on file for this email and facility."
                  : "Claim request received — pending quick phone verification."}
              </div>
              <h2 id="claim-confirmed-heading">What Happens Next</h2>
              <p>
                Thank you for claiming <strong>{f.name}</strong> (CDSS{" "}
                <span class="mono">#{f.cdss_facility_number}</span>)
                {props.submitted.referenceId ? (
                  <>
                    {" "}
                    &middot; Reference <span class="mono">#{props.submitted.referenceId}</span>
                  </>
                ) : null}
                .
              </p>
              <ol class="claim-steps">
                <li>
                  <strong>Quick ownership verification:</strong> To prevent unauthorized edits, we verify every claim
                  with a brief 2-minute call to the official phone number registered with California CDSS (
                  <span class="mono">{f.phone ?? "official state record"}</span>).
                </li>
                <li>
                  <strong>Founding Operator activation ($0 commission):</strong> Once verified, we can activate your
                  live open-bed count, direct inquiry details, and care-specialty tags across the directory and our
                  Claude / ChatGPT MCP server.
                </li>
                <li>
                  <strong>CDSS records stay untouched:</strong> Official California licensing, inspection, and citation
                  records always sync directly from CDSS CCLD.
                </li>
              </ol>
              <div class="actions-row" style="margin-top:1.25rem;">
                <a class="btn-primary" href={`/facility/${f.cdss_facility_number}`}>
                  Return to Facility Dossier
                </a>
                <a class="btn-secondary" href="/">
                  Back to Directory
                </a>
              </div>
            </section>
          ) : (
            <section class="panel" aria-labelledby="claim-form-heading">
              <h2 id="claim-form-heading">
                {isProbation ? "Request Verified Profile Updates" : "Founding Operator Claim Request"}
              </h2>

              {isProbation ? (
                <div class="alert-banner alert-banner-warn" role="alert">
                  Note: Because CDSS lists this facility on Probation, official state probation notices and citation
                  records always remain prominently displayed on the public profile.
                </div>
              ) : null}

              {props.errorMessage ? (
                <div class="alert-banner" role="alert">
                  {props.errorMessage}
                </div>
              ) : null}

              <form
                method="post"
                action={`/facility/${f.cdss_facility_number}/claim`}
                class="claim-form"
                novalidate={false}
              >
                <div class="claim-hp" aria-hidden="true">
                  <label for="website_url">Leave this field blank</label>
                  <input id="website_url" name="website_url" type="text" tabindex={-1} autocomplete="off" />
                </div>

                <div class="claim-grid">
                  <div class="field">
                    <label for="claim-contact-name">Your Full Name *</label>
                    <input
                      id="claim-contact-name"
                      name="contact_name"
                      type="text"
                      required
                      maxlength={120}
                      autocomplete="name"
                      placeholder="e.g. Maria Santos"
                      value={vals.contact_name ?? ""}
                    />
                  </div>

                  <div class="field">
                    <label for="claim-role">Your Role *</label>
                    <select id="claim-role" name="role" required>
                      {ROLE_OPTIONS.map((opt) => (
                        <option value={opt.value} selected={(vals.role ?? "administrator") === opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div class="field">
                    <label for="claim-email">Email Address *</label>
                    <input
                      id="claim-email"
                      name="email"
                      type="email"
                      required
                      maxlength={160}
                      autocomplete="email"
                      placeholder="name@example.com"
                      value={vals.email ?? ""}
                    />
                  </div>

                  <div class="field">
                    <label for="claim-phone">Direct Phone Number *</label>
                    <input
                      id="claim-phone"
                      name="phone"
                      type="tel"
                      required
                      maxlength={32}
                      autocomplete="tel"
                      placeholder="(916) 555-0199"
                      value={vals.phone ?? ""}
                    />
                  </div>

                  <div class="field">
                    <label for="claim-open-beds">Current Open Beds (Optional)</label>
                    <input
                      id="claim-open-beds"
                      name="open_beds"
                      type="number"
                      min={0}
                      max={500}
                      inputmode="numeric"
                      placeholder="e.g. 2"
                      value={vals.open_beds ?? ""}
                    />
                  </div>

                  <div class="field">
                    <label for="claim-rate-range">Typical Monthly Rate Range (Optional)</label>
                    <input
                      id="claim-rate-range"
                      name="monthly_rate_range"
                      type="text"
                      maxlength={80}
                      placeholder="e.g. $4,500–$6,500/mo"
                      value={vals.monthly_rate_range ?? ""}
                    />
                  </div>
                </div>

                <div class="field" style="margin-top:0.85rem;">
                  <label for="claim-notes">Care Specialties, Room Types, or Factual Notes (Optional)</label>
                  <textarea
                    id="claim-notes"
                    name="notes"
                    rows={4}
                    maxlength={1000}
                    placeholder="e.g. Memory care, hospice waiver, non-ambulatory beds, awake night staff, private/shared rooms, or best time for verification call..."
                  >
                    {vals.notes ?? ""}
                  </textarea>
                </div>

                <label class="claim-checkbox">
                  <input type="checkbox" name="attestation" value="yes" required checked={Boolean(vals.attestation)} />
                  <span>
                    I confirm I am an authorized representative of <strong>{f.name}</strong> and understand that
                    official California CDSS licensing, inspection, and citation records cannot be altered or removed.
                  </span>
                </label>

                <div class="actions-row" style="margin-top:1.15rem;">
                  <button class="btn-primary" type="submit">
                    Request Free Founding Operator Access
                  </button>
                  <a class="btn-secondary" href={`/facility/${f.cdss_facility_number}`}>
                    Cancel
                  </a>
                </div>
              </form>
            </section>
          )}
        </div>

        <aside aria-label="CDSS facility summary">
          <section class="panel">
            <h2>Official CDSS Record</h2>
            <div class="badges" style="margin-bottom:0.85rem;">
              <StatusBadge status={f.license_status} />
              {f.capacity !== null ? <span class="badge badge-neutral tabular">{f.capacity} Licensed Beds</span> : null}
              {f.accepts_alw_medi_cal ? <span class="badge badge-alw">Medi-Cal ALW</span> : null}
            </div>
            <dl class="kv-list">
              <dt>CDSS License #</dt>
              <dd class="mono">{f.cdss_facility_number}</dd>
              <dt>Address</dt>
              <dd>{fullAddr || "Not listed"}</dd>
              <dt>CDSS Phone on File</dt>
              <dd class="mono">{f.phone ?? "Not listed"}</dd>
              <dt>Licensee</dt>
              <dd>{f.licensee ?? "Not listed"}</dd>
              <dt>Administrator</dt>
              <dd>{f.administrator ?? "Not listed"}</dd>
            </dl>
            <p class="viz-card-note" style="margin-top:0.85rem;">
              <strong>How verification works:</strong> We verify every claim against the state-listed phone number and
              administrator record above before publishing open-bed updates. Zero referral fees or move-in commissions.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
