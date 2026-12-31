import type { FacilityChangeFeedResult } from "@rcfe/db";

/**
 * Compact Markdown regulatory & enforcement change feed (/changes.md) for
 * AI assistants, hospital discharge teams, attorneys, and journalists.
 */
export function renderChangesMarkdown(feed: FacilityChangeFeedResult, baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const t = feed.totals;
  const scope = feed.county ? `${feed.county} County, CA` : "Statewide California";

  const lines: string[] = [
    `# California RCFE Licensing & Enforcement Activity (${scope}, Last ${feed.days} Days)`,
    "",
    "> Automated daily diff of official California CDSS CCLD & DHCS Medi-Cal ALW records. Deterministic change tracking — never AI-generated.",
    "",
    "## Summary Counts",
    "",
    `- **New Type A Citation Jumps:** ${t.typeAIncreases}`,
    `- **License Status Transitions:** ${t.statusChanged}`,
    `- **Administrator Turnover:** ${t.administratorChanged}`,
    `- **New Facilities Added:** ${t.facilityAdded}`,
    `- **Capacity Changes:** ${t.capacityChanged}`,
    `- **Medi-Cal ALW Roster Changes:** ${t.alwChanged}`,
    `- **Clinical Clearance Changes:** ${t.clinicalClearanceChanged}`,
    `- **Total Events in Window:** ${t.totalEvents}`,
    "",
    `## Recent Events (${feed.events.length} shown, filter: \`${feed.eventFilter}\`)`,
    "",
  ];

  if (feed.events.length === 0) {
    lines.push("No matching regulatory change events detected in this window.");
  } else {
    for (const ev of feed.events) {
      const deltaNote =
        ev.eventType === "citations_changed" && ev.typeADelta !== null && ev.typeADelta > 0
          ? ` **[+${ev.typeADelta} Type A]**`
          : "";
      lines.push(
        `- **${ev.detectedAt.slice(0, 10)}** | **${ev.facilityName}** (\`${ev.cdssFacilityNumber}\`, ${ev.city ?? ""}${ev.city && ev.county ? ", " : ""}${ev.county ?? "CA"}) — \`${ev.eventType}\`${deltaNote}: ${ev.oldValue ?? "None"} -> ${ev.newValue ?? "None"} — [Dossier](${cleanBase}/facility/${ev.cdssFacilityNumber})`,
      );
    }
  }

  lines.push(
    "",
    "## Machine Links",
    "",
    `- **Human Activity Feed:** ${cleanBase}/changes`,
    `- **JSON API:** ${cleanBase}/api/v1/changes`,
    `- **Data Sources & Audit Ledger:** ${cleanBase}/sources`,
    "",
  );

  return lines.join("\n");
}
