import type { DataSourcesLedger } from "@rcfe/db";

/**
 * Compact Markdown provenance & methodology ledger (/sources.md) for
 * AI assistants, researchers, and journalists verifying data sources.
 */
export function renderSourcesMarkdown(ledger: DataSourcesLedger, baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cov = ledger.coverage;

  const lines: string[] = [
    "# California RCFE Catalog — Data Sources, Provenance & Methodology",
    "",
    "> Independent open-data directory (not affiliated with the State of California). Every license status, Title 22 citation note, clinical clearance, hospital distance, and county metric is deterministically parsed from official public California and U.S. government datasets — never AI-generated or pay-to-hide.",
    "",
    "## Live Coverage Snapshot",
    "",
    `- **Total CDSS Facilities Cataloged:** ${cov.totalFacilities.toLocaleString("en-US")} (${cov.licensedFacilities.toLocaleString("en-US")} actively licensed)`,
    `- **CDSS Clinical Clearances Verified:** ${cov.clinicalVerifiedFacilities.toLocaleString("en-US")} licensed facilities (event-driven same-day refresh + 150/day rolling sweep)`,
    `- **Medi-Cal ALW Licensed Matches:** ${cov.alwLicensedFacilities.toLocaleString("en-US")}`,
    `- **Geocoded PostGIS Facilities:** ${cov.geocodedFacilities.toLocaleString("en-US")}`,
    `- **Active CA HCAI Acute-Care Hospitals:** ${cov.acuteHospitals.toLocaleString("en-US")}`,
    `- **US Census California Counties:** ${cov.countiesDemographics} / 58`,
    "",
    "## Official Government Sync Ledger",
    "",
    "| Agency & Dataset | Last Verified (UTC) | Records | Cadence | File / SHA-256 | Official Portal |",
    "| --- | --- | ---: | --- | --- | --- |",
  ];

  for (const feed of ledger.feeds) {
    const ts = feed.lastSucceededAt
      ? `${feed.lastSucceededAt.slice(0, 10)} ${feed.lastSucceededAt.slice(11, 16)}Z`
      : "Scheduled";
    const rec = feed.recordsRead !== null ? feed.recordsRead.toLocaleString("en-US") : "—";
    const fingerprint = [
      feed.sourceFilename ? `\`${feed.sourceFilename}\`` : null,
      feed.sourceSha256 ? `\`sha256:${feed.sourceSha256.slice(0, 12)}\`` : null,
    ]
      .filter(Boolean)
      .join(" ") || "Per-record hash";

    lines.push(
      `| **${feed.agency}** — ${feed.datasetName} | ${ts} | ${rec} | ${feed.cadence} | ${fingerprint} | ${feed.officialPortalUrl} |`,
    );
  }

  lines.push(
    "",
    "## Deterministic Methodology & Guardrails",
    "",
    "- **Zero LLM-Generated Compliance Claims:** Title 22 CCR / CA Health & Safety Code citation summaries are deterministic statute lookups, never LLM-synthesized.",
    "- **CDSS Clinical Clearances:** Parsed deterministically from official CDSS `FacilityDetail` Client Served codes (`983 - RCFE / DEMENTIA`) and verbatim licensing comments; exact CDSS text is preserved verbatim.",
    "- **Statutory Non-Commercial Guardrails:** Non-`Licensed` facilities (`Pending`, `Probation`, `Closed`) and Medi-Cal ALW participants strictly carry `can_route_paid_leads: false` under CA H&S Code § 1569.47 and federal Anti-Kickback principles.",
    "- **Hospital Distances:** PostGIS straight-line (`ST_Distance`) mileage to active CA HCAI General Acute Care Hospitals, not live ambulance drive time.",
    "- **Operator Portfolio:** Grouped by exact normalized CDSS legal `Licensee` entity name; separate single-property LLCs are not merged.",
    "",
    "## How to Verify or Report a Discrepancy",
    "",
    "- **Verify directly on California CDSS:** Every facility links straight to `https://www.ccld.dss.ca.gov/carefacilitysearch/FacDetail/<9-digit-id>`.",
    "- **CDSS Licensing Complaint Hotline:** 1-844-538-8766 | **CA Long-Term Care Ombudsman:** 1-800-231-4024",
    "- **Report a catalog sync/parsing discrepancy:** claims@californiaresidentialcarefacility.com or https://github.com/sohalp/AgentRCFECatalog/issues",
    `- **Audit JSON API:** ${cleanBase}/api/v1/sources`,
    `- **Human Verification Page:** ${cleanBase}/sources`,
    "",
  );

  return lines.join("\n");
}
