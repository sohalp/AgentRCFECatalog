import type {
  CityCatalogSummary,
  CountyCatalogSummary,
  DetailedFacilityProfile,
  FacilitySearchHit,
} from "@rcfe/db";

function facilityTypeLabel(code: string): string {
  if (code === "RCFE_SMALL_BOARD_AND_CARE") return "Small Board & Care Home (1–6 Beds)";
  if (code === "RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY") return "Continuing Care Retirement Community (CCRC)";
  return "Assisted Living Community (7+ Beds)";
}

/**
 * Compact, high-signal Markdown mirror (/facility/{id}.md) engineered for
 * LLM agents — cuts token overhead by ~75–85% compared to full SSR HTML.
 */
export function renderFacilityMarkdown(
  profile: DetailedFacilityProfile,
  baseUrl: string,
): string {
  const f = profile.facility;
  const c = f.compliance_summary_reported;
  const c3 = f.compliance_summary_3yr_complaints;

  const lines: string[] = [
    `# ${f.name}`,
    "",
    `- **CDSS Facility Number:** \`${f.cdss_facility_number}\``,
    `- **License Status:** ${f.license_status}${f.license_effective_date ? ` (licensed since ${f.license_effective_date})` : ""}${f.closed_date ? ` (closed ${f.closed_date})` : ""}`,
    `- **Classification:** ${facilityTypeLabel(f.facility_type)} (\`${f.facility_type}\`)`,
    `- **Licensed Capacity:** ${f.capacity !== null ? `${f.capacity} beds` : "Not specified"}`,
    `- **Medi-Cal Assisted Living Waiver (ALW):** ${f.accepts_alw_medi_cal ? "Yes" : "No"}`,
    `- **Paid Referral Eligibility (CA H&S Code § 1569.47 / ALW):** ${f.can_route_paid_leads ? "Eligible" : "Blocked"}`,
  ];

  if (profile.statusWarning) {
    lines.push("", `> **${profile.statusWarning}**`);
  }

  lines.push(
    "",
    "## Location & Contact",
    "",
    `- **Address:** ${[f.location.address, f.location.city, f.location.state, f.location.zip].filter(Boolean).join(", ") || "Not listed"}`,
    `- **County:** ${f.location.county ?? "Unknown"}`,
    `- **Coordinates:** ${f.location.lat !== null && f.location.lng !== null ? `${f.location.lat}, ${f.location.lng}` : "Unavailable"}`,
    `- **Phone:** ${f.phone ?? "Not listed"}`,
    `- **Licensee:** ${f.licensee ?? "Not listed"}`,
    `- **Administrator:** ${f.administrator ?? "Not listed"}`,
    `- **CDSS Regional Office:** ${f.regional_office ?? "Not listed"}`,
    ...(f.clinical_clearances?.district_office_name
      ? [
          `- **CDSS District Office:** ${f.clinical_clearances.district_office_name}${f.clinical_clearances.district_office_phone ? ` (${f.clinical_clearances.district_office_phone})` : ""}`,
        ]
      : []),
  );

  if (f.clinical_clearances) {
    const cl = f.clinical_clearances;
    lines.push(
      "",
      "## CDSS Clinical Clearances & Waivers",
      "",
      `- **Verified:** ${cl.verified_at.slice(0, 10)} (CDSS FacilityDetail API)`,
      `- **Dementia / Memory Care Cleared:** ${cl.dementia_care_cleared ? "Yes" : "No"}${cl.delayed_egress_approved ? " (Delayed Egress / Secured Perimeter Approved)" : ""}`,
      `- **Hospice Waiver:** ${cl.hospice_waiver_approved ? `Yes${cl.hospice_waiver_capacity !== null ? ` (up to ${cl.hospice_waiver_capacity} residents)` : ""}` : "Not listed"}`,
      `- **Non-Ambulatory Beds:** ${cl.non_ambulatory_capacity !== null ? cl.non_ambulatory_capacity : "Not specified"}`,
      `- **Bedridden Beds:** ${cl.bedridden_capacity !== null ? cl.bedridden_capacity : "Not specified"}`,
      ...(cl.cdss_clearance_comments ? [`- **Verbatim CDSS Note:** ${cl.cdss_clearance_comments}`] : []),
    );
  }

  lines.push(
    "",
    "## Compliance Summary",
    "",
    `_${c.window_note}_`,
    "",
    `- **Type A Citations (Immediate Risk):** ${c.type_a_citations}`,
    `- **Type B Citations (Indirect Risk):** ${c.type_b_citations}`,
    `- **Substantiated Allegations:** ${c.substantiated_complaints}`,
    `- **Inconclusive Allegations:** ${c.inconclusive_complaints}`,
    `- **Unsubstantiated Allegations:** ${c.unsubstantiated_complaints}`,
    `- **Total Visits:** ${c.total_visits}`,
    `- **Last Visit Date:** ${c.last_visit_date ?? "None recorded"}`,
    `- **3-Year Complaint Activity:** ${c3.complaints_logged} logged, ${c3.substantiated_allegations} substantiated, ${c3.type_a_citations} Type A, ${c3.type_b_citations} Type B`,
  );

  if (profile.complianceSignals) {
    const sig = profile.complianceSignals;
    lines.push(
      `- **Complaint Substantiation Rate:** ${sig.complaintSubstantiationRatePct !== null ? `${sig.complaintSubstantiationRatePct}% (${sig.substantiatedAllegations}/${sig.totalAllegations})` : "None recorded"}`,
      `- **Inspection Freshness:** ${sig.daysSinceLastVisit !== null ? `${sig.daysSinceLastVisit} days since last visit (${sig.inspectionFreshness})` : "Unrecorded"}`,
      `- **Administrator Changes (12m):** ${sig.administratorChanges12m}`,
    );
  }

  if (profile.repeatCitations && profile.repeatCitations.length > 0) {
    lines.push("", "### Repeat Citations (Cited 2+ Times)", "");
    for (const rc of profile.repeatCitations) {
      lines.push(
        `- **${rc.authority} § ${rc.baseSection}** (${rc.count}x) — ${rc.title}${rc.latestPocDate ? ` (latest POC ${rc.latestPocDate})` : ""}`,
      );
    }
  }

  if (profile.operatorPortfolio) {
    const op = profile.operatorPortfolio;
    lines.push(
      "",
      "### Operator Portfolio",
      "",
      `- **Licensee:** ${op.licensee} (${op.totalFacilities} CA facilities: ${op.licensedFacilities} licensed, ${op.probationFacilities} probation, ${op.closedFacilities} closed; ${op.totalLicensedBeds} licensed beds; ${op.totalTypeACitations} Type A / ${op.totalTypeBCitations} Type B across portfolio)`,
    );
    for (const sf of op.sisterFacilities) {
      lines.push(
        `  - [${sf.name}](${baseUrl}/facility/${sf.cdssFacilityNumber}) (${sf.city ?? sf.county ?? "CA"}, ${sf.licenseStatus}, ${sf.typeACitations} Type A)`,
      );
    }
  }

  if (profile.nearestHospitals && profile.nearestHospitals.length > 0) {
    lines.push("", "### Nearest Acute-Care Hospitals & ERs (CA HCAI)", "");
    for (const h of profile.nearestHospitals) {
      lines.push(
        `- **${h.facilityName}** — ${h.distanceMiles.toFixed(1)} mi (${h.city ?? h.county ?? "CA"}; ${h.hasEmergencyDept ? (h.erServiceLevel ?? "Emergency Dept") : "No ER listed"}${h.totalBeds ? `; ${h.totalBeds} beds` : ""})`,
      );
    }
  }

  lines.push("", "### Deterministic Title 22 / H&S Code Citation Notes", "");
  if (c.plain_english_notes.length === 0) {
    lines.push("No Title 22 or Health & Safety Code citation numbers reported in the current CDSS transparency window.");
  } else {
    for (const note of c.plain_english_notes) {
      lines.push(`- ${note}`);
    }
  }

  if (profile.recentInspections.length > 0) {
    lines.push("", "### Recent Inspection & Visit Dates", "");
    for (const insp of profile.recentInspections.slice(0, 10)) {
      lines.push(`- ${insp.visitDate} (${insp.visitCategory})`);
    }
  }

  lines.push(
    "",
    "## Provenance & Machine Links",
    "",
    `- **Official CDSS Record:** ${f.provenance.source_url}`,
    `- **Raw Official CDSS FacilityDetail JSON:** https://www.ccld.dss.ca.gov/transparencyapi/api/FacilityDetail/${f.cdss_facility_number}`,
    `- **Dataset Source:** ${f.provenance.dataset_source}`,
    `- **Last Verified:** ${f.provenance.last_verified_at}`,
    `- **Data Sources & Methodology Ledger:** ${baseUrl}/sources ([.md](${baseUrl}/sources.md) | [JSON](${baseUrl}/api/v1/sources))`,
    `- **Canonical JSON API:** ${baseUrl}/api/v1/facilities/${f.cdss_facility_number}`,
    `- **Human Profile Page:** ${baseUrl}/facility/${f.cdss_facility_number}`,
    "",
  );

  return lines.join("\n");
}

export function renderLlmsTxt(baseUrl: string, summary: CountyCatalogSummary): string {
  const t = summary.totals;
  return `# California RCFE Catalog

> Public, deterministic directory and API of all ${t.totalFacilities.toLocaleString("en-US")} California Residential Care Facilities for the Elderly (RCFEs), synced daily from the California Department of Social Services (CDSS CCLD) and Department of Health Care Services (DHCS) Medi-Cal Assisted Living Waiver (ALW) rosters.

## Key Facts
- Total cataloged facilities: ${t.totalFacilities.toLocaleString("en-US")} (${t.licensed.toLocaleString("en-US")} Licensed, ${t.probation} On Probation, ${t.pending.toLocaleString("en-US")} Pending, ${t.closed.toLocaleString("en-US")} Closed)
- Licensed small 1–6 bed board-and-care homes: ${t.smallBoardAndCareLicensed.toLocaleString("en-US")}
- Licensed 7+ bed assisted living communities: ${t.assistedLivingLicensed.toLocaleString("en-US")}
- Medi-Cal Assisted Living Waiver (ALW) participating RCFEs: ${t.alwLicensed.toLocaleString("en-US")} actively licensed
- Geocoded PostGIS coverage: ${t.geocoded.toLocaleString("en-US")} facilities
- Last CDSS sync: ${summary.lastSuccessfulSyncAt ?? "See /api/v1/stats"}

## Agent & Machine Endpoints
- [Remote MCP Server (Streamable HTTP)](${baseUrl}/mcp): Direct Model Context Protocol endpoint exposing \`search_rcfes\`, \`get_facility_profile\`, \`compare_rcfes\`, \`get_california_rcfe_stats\`, and 3 curated workflows for Claude, ChatGPT, and care-navigation agents.
- [MCP Server Card (SEP-2127)](${baseUrl}/.well-known/mcp/server-card.json): Auto-discovery metadata for MCP clients and registries (also served at \`/.well-known/mcp.json\`).
- [API Catalog (RFC 9727)](${baseUrl}/.well-known/api-catalog): Standard \`application/linkset+json\` index linking both the REST API and Remote MCP Server.
- [OpenAPI 3.1 Specification](${baseUrl}/openapi.json): Complete REST API schema for programmatic search, facility lookup, comparison, and stats.
- [Search Facilities REST API](${baseUrl}/api/v1/facilities): Multi-constraint JSON search (PostGIS radius around lat/lng, city, or ZIP; capacity; zero Type A citations; Medi-Cal ALW; license status).
- [Markdown Mirrors & Content Negotiation](${baseUrl}/facility/312700311.md): Append \`.md\` to any \`/facility/{id}\`, \`/city/{slug}\`, \`/county/{slug}\`, or \`/guides/{slug}\` URL — or send \`Accept: text/markdown\` — for a token-efficient Markdown dossier (~83% smaller than HTML).
- [Statewide & County Stats API](${baseUrl}/api/v1/stats): Live regulatory and ALW breakdown statewide or by \`?county=Placer\`.
- [Live Regulatory & Enforcement Change Feed](${baseUrl}/changes): Daily CDSS/DHCS diff tracking new Type A citations, Probation/Closures, and administrator turnover ([Markdown](${baseUrl}/changes.md) | [JSON](${baseUrl}/api/v1/changes)).
- [Data Sources, SHA-256 Audit Ledger & Methodology](${baseUrl}/sources): Live verification ledger of all official CDSS, DHCS, CA HCAI, and U.S. Census feeds ([Markdown](${baseUrl}/sources.md) | [JSON](${baseUrl}/api/v1/sources)).
- [Full Context Guide](${baseUrl}/llms-full.txt): Complete California RCFE regulatory definitions, Title 22 citation guide, and compliance guardrails.

## California Regulatory Guides (Live Data + Markdown Mirrors)
- [Type A vs. Type B Citations Guide](${baseUrl}/guides/type-a-vs-type-b-citations) ([.md](${baseUrl}/guides/type-a-vs-type-b-citations.md))
- [Medi-Cal Assisted Living Waiver (ALW) Guide](${baseUrl}/guides/medi-cal-assisted-living-waiver-alw) ([.md](${baseUrl}/guides/medi-cal-assisted-living-waiver-alw.md))
- [Small 6-Bed Board & Care vs. Assisted Living Guide](${baseUrl}/guides/board-and-care-vs-assisted-living-california) ([.md](${baseUrl}/guides/board-and-care-vs-assisted-living-california.md))

## Browse By City & Launch Focus Metro
- [All California Cities](${baseUrl}/cities) — [Rocklin](${baseUrl}/city/rocklin), [Roseville](${baseUrl}/city/roseville), [Sacramento](${baseUrl}/city/sacramento), [Folsom](${baseUrl}/city/folsom), [Los Angeles](${baseUrl}/city/los-angeles), [San Diego](${baseUrl}/city/san-diego)
- [Placer County RCFEs](${baseUrl}/county/placer) & [Sacramento County RCFEs](${baseUrl}/county/sacramento)
`;
}

export function renderLlmsFullTxt(baseUrl: string, summary: CountyCatalogSummary): string {
  return `${renderLlmsTxt(baseUrl, summary)}
---

## California RCFE Regulatory Definitions

### Facility Classifications
- \`RCFE_SMALL_BOARD_AND_CARE\`: Licensed for 1–6 beds (residential neighborhood board-and-care homes).
- \`RCFE_ASSISTED_LIVING\`: Licensed for 7+ beds (larger assisted living communities).
- \`RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY\`: CCRC campuses licensed as RCFEs.

### Citation Severity (Title 22 CCR Div. 6 Ch. 8 & CA H&S Code § 1569)
- **Type A Citation:** Immediate health, safety, or personal rights risk to residents.
- **Type B Citation:** Indirect or potential risk if not corrected.
- **POC Date:** Plan of Correction target/completion date.
- All \`plain_english_notes\` are deterministic lookups against California Title 22 & Health & Safety Code statutes — never LLM-synthesized.

### Statutory Compliance Guardrails
1. **CA Health & Safety Code § 1569.47:** Referring any person for compensation to a non-\`Licensed\` RCFE (\`Pending\`, \`Probation\`, \`Closed\`, \`Unlicensed\`) is a misdemeanor. Every non-\`Licensed\` facility is retained for safety verification and carries \`can_route_paid_leads: false\`.
2. **Federal Anti-Kickback / Medi-Cal ALW:** Zero placement or referral fees may ever be charged for Medi-Cal Assisted Living Waiver placements. Every facility with \`accepts_alw_medi_cal: true\` carries \`can_route_paid_leads: false\`.

## REST API Query Examples
- Licensed 6-bed homes within 10 miles of Rocklin with zero Type A citations:
  \`GET ${baseUrl}/api/v1/facilities?city=Rocklin&radius_miles=10&max_capacity=6&zero_type_a=true&limit=10\`
- Licensed Sacramento County facilities accepting Medi-Cal ALW:
  \`GET ${baseUrl}/api/v1/facilities?county=Sacramento&alw_only=true&limit=20\`
- Full profile JSON for CDSS facility 312700311:
  \`GET ${baseUrl}/api/v1/facilities/312700311\`
- Token-efficient Markdown dossier for CDSS facility 312700311:
  \`GET ${baseUrl}/facility/312700311.md\`
`;
}

export function renderCityMarkdown(
  summary: CityCatalogSummary,
  displayCity: string,
  hits: ReadonlyArray<FacilitySearchHit>,
  baseUrl: string,
): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const lines: string[] = [
    `# ${displayCity}, CA — Residential Care Facilities for the Elderly (RCFEs)`,
    "",
    `- **County:** ${summary.primaryCounty ?? "California"}`,
    `- **Actively Licensed RCFEs:** ${summary.totals.licensed} (${summary.totals.totalFacilities} total cataloged including Closed/Pending/Probation)`,
    `- **Small Board & Care Homes (1–6 Beds):** ${summary.totals.smallBoardAndCareLicensed}`,
    `- **Assisted Living Communities (7+ Beds):** ${summary.totals.assistedLivingLicensed}`,
    `- **Zero Reported Type A Citations:** ${summary.totals.zeroTypeALicensed}`,
    `- **Medi-Cal Assisted Living Waiver (ALW):** ${summary.totals.alwLicensed}`,
    `- **Last CDSS Sync:** ${summary.lastSuccessfulSyncAt ?? "Daily"}`,
    "",
    "## Licensed Facilities (Sorted by Cleanest Compliance)",
    "",
  ];

  for (const hit of hits) {
    const f = hit.facility;
    const c = f.compliance_summary_reported;
    lines.push(
      `- **${f.name}** (CDSS \`${f.cdss_facility_number}\`) — ${f.capacity ?? "?"} beds, Type A: ${c.type_a_citations}, Type B: ${c.type_b_citations}, ALW: ${f.accepts_alw_medi_cal ? "Yes" : "No"} — [Dossier](${cleanBase}/facility/${f.cdss_facility_number}) | [Markdown](${cleanBase}/facility/${f.cdss_facility_number}.md)`,
    );
  }

  lines.push(
    "",
    "## Machine Links",
    "",
    `- **Human Page:** ${cleanBase}/city/${summary.slug}`,
    `- **REST API Query:** ${cleanBase}/api/v1/facilities?city=${encodeURIComponent(displayCity)}&license_status=Licensed`,
    `- **Remote MCP Endpoint:** ${cleanBase}/mcp`,
    "",
  );

  return lines.join("\n");
}

export function renderCountyMarkdown(
  countyName: string,
  slug: string,
  summary: CountyCatalogSummary,
  hits: ReadonlyArray<FacilitySearchHit>,
  baseUrl: string,
): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const t = summary.totals;
  const lines: string[] = [
    `# ${countyName} County, CA — Residential Care Facilities for the Elderly (RCFEs)`,
    "",
    `- **Actively Licensed RCFEs:** ${t.licensed.toLocaleString("en-US")} (${t.totalFacilities.toLocaleString("en-US")} total cataloged)`,
    `- **Small Board & Care Homes (1–6 Beds):** ${t.smallBoardAndCareLicensed.toLocaleString("en-US")}`,
    `- **Assisted Living Communities (7+ Beds):** ${t.assistedLivingLicensed.toLocaleString("en-US")}`,
    `- **Medi-Cal ALW Licensed Facilities:** ${t.alwLicensed.toLocaleString("en-US")}`,
    `- **On Probation:** ${t.probation} | **Pending:** ${t.pending} | **Closed:** ${t.closed}`,
    ...(summary.demographics
      ? [
          `- **Senior Population (US Census ${summary.demographics.popVintageYear}):** ${summary.demographics.pop75Plus.toLocaleString("en-US")} aged 75+ (${summary.demographics.senior75PlusSharePct ?? 0}% of population), ${summary.demographics.pop65Plus.toLocaleString("en-US")} aged 65+`,
          `- **Licensed Beds per 1k Seniors (75+):** ${summary.demographics.bedsPer1kSeniors75Plus !== null ? summary.demographics.bedsPer1kSeniors75Plus.toFixed(1) : "N/A"}`,
          ...(summary.demographics.medianHouseholdIncome
            ? [
                `- **Median Household Income (SAIPE ${summary.demographics.incomeVintageYear ?? ""}):** $${summary.demographics.medianHouseholdIncome.toLocaleString("en-US")}`,
              ]
            : []),
        ]
      : []),
    `- **Last CDSS Sync:** ${summary.lastSuccessfulSyncAt ?? "Daily"}`,
    "",
    "## Top Licensed Facilities (Sorted by Cleanest Compliance)",
    "",
  ];

  for (const hit of hits) {
    const f = hit.facility;
    const c = f.compliance_summary_reported;
    lines.push(
      `- **${f.name}** (${f.location.city ?? countyName}, CDSS \`${f.cdss_facility_number}\`) — ${f.capacity ?? "?"} beds, Type A: ${c.type_a_citations}, Type B: ${c.type_b_citations}, ALW: ${f.accepts_alw_medi_cal ? "Yes" : "No"} — [Dossier](${cleanBase}/facility/${f.cdss_facility_number}) | [Markdown](${cleanBase}/facility/${f.cdss_facility_number}.md)`,
    );
  }

  lines.push(
    "",
    "## Machine Links",
    "",
    `- **Human Page:** ${cleanBase}/county/${slug}`,
    `- **REST API Query:** ${cleanBase}/api/v1/facilities?county=${encodeURIComponent(countyName)}&license_status=Licensed`,
    `- **Stats JSON:** ${cleanBase}/api/v1/stats?county=${encodeURIComponent(countyName)}`,
    `- **Remote MCP Endpoint:** ${cleanBase}/mcp`,
    "",
  );

  return lines.join("\n");
}
