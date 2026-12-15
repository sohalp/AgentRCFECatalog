import type { FacilityComparisonResult } from "@rcfe/db";

export function renderCompareMarkdown(result: FacilityComparisonResult, baseUrl: string): string {
  const list = result.facilities;
  if (list.length === 0) {
    return `# California RCFE Side-by-Side Comparison

No facilities selected yet. Pass 2 to 5 comma-separated 9-digit CDSS facility numbers via:

\`${baseUrl}/compare.md?ids=312700311,312701001,312700574\`
`;
  }

  const headerNames = list.map((f) => `[${f.name}](${baseUrl}/facility/${f.cdss_facility_number})`).join(" | ");
  const sep = list.map(() => "---").join(" | ");
  const row = (label: string, fn: (f: (typeof list)[number]) => string) =>
    `| **${label}** | ${list.map(fn).join(" | ")} |`;

  const missingNote =
    result.missingIds.length > 0
      ? `\n> Missing CDSS IDs: ${result.missingIds.join(", ")}\n`
      : "";

  return `# California RCFE Side-by-Side Comparison (${list.length} Facilities)

- **Shareable Web Comparison:** ${baseUrl}/compare?ids=${list.map((f) => f.cdss_facility_number).join(",")}
- **Sources:** California CDSS CCLD & DHCS Medi-Cal ALW
${missingNote}
| Metric | ${headerNames} |
| --- | ${sep} |
${row("CDSS Facility #", (f) => `\`${f.cdss_facility_number}\``)}
${row("License Status", (f) => f.license_status)}
${row("Licensed Beds", (f) => (f.capacity !== null ? `${f.capacity}` : "Unspecified"))}
${row("Medi-Cal ALW", (f) => (f.accepts_alw_medi_cal ? "Yes" : "No"))}
${row("Type A Citations", (f) => `${f.compliance_summary_reported.type_a_citations}`)}
${row("Type B Citations", (f) => `${f.compliance_summary_reported.type_b_citations}`)}
${row("Substantiated Complaints", (f) => `${f.compliance_summary_reported.substantiated_complaints} (${f.compliance_summary_3yr_complaints.substantiated_allegations} in 3yr)`)}
${row("Total Visits", (f) => `${f.compliance_summary_reported.total_visits}`)}
${row("Last Visit Date", (f) => f.compliance_summary_reported.last_visit_date ?? "None recorded")}
${row("City / County", (f) => [f.location.city, f.location.county].filter(Boolean).join(", "))}
${row("Official CDSS Link", (f) => `[CDSS Record](${f.provenance.source_url})`)}
`;
}
