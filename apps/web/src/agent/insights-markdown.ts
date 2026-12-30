import type { StatewideInsightsSnapshot } from "@rcfe/db";

export function renderInsightsMarkdown(insights: StatewideInsightsSnapshot, baseUrl: string): string {
  const t = insights.totals;
  const zeroAPct = t.licensed > 0 ? ((t.zeroTypeALicensed / t.licensed) * 100).toFixed(1) : "0.0";
  const oneTwoPct = t.licensed > 0 ? ((t.oneToTwoTypeALicensed / t.licensed) * 100).toFixed(1) : "0.0";
  const threePlusPct = t.licensed > 0 ? ((t.threePlusTypeALicensed / t.licensed) * 100).toFixed(1) : "0.0";
  const syncedDate = insights.lastSuccessfulSyncAt ? insights.lastSuccessfulSyncAt.slice(0, 10) : "daily";

  const tierRows = insights.sizeTiers
    .map(
      (s) =>
        `| ${s.label} (${s.rangeLabel}) | ${s.facilities.toLocaleString("en-US")} (${s.facilitySharePct}%) | ${s.beds.toLocaleString("en-US")} (${s.bedSharePct}%) |`,
    )
    .join("\n");

  const citationRows = insights.topCitations
    .map(
      (c, i) =>
        `| #${i + 1} | ${c.authority} § ${c.baseSection} | ${c.title} | ${c.citationCount.toLocaleString("en-US")} | ${c.facilitiesCited.toLocaleString("en-US")} |`,
    )
    .join("\n");

  const topCounties = insights.counties
    .slice(0, 15)
    .map((c) => {
      const cleanPct = c.licensed > 0 ? `${((c.zeroTypeALicensed / c.licensed) * 100).toFixed(1)}%` : "N/A";
      const bedsPer1k =
        c.demographics?.bedsPer1kSeniors75Plus !== null &&
        c.demographics?.bedsPer1kSeniors75Plus !== undefined
          ? c.demographics.bedsPer1kSeniors75Plus.toFixed(1)
          : "N/A";
      const income = c.demographics?.medianHouseholdIncome
        ? `$${c.demographics.medianHouseholdIncome.toLocaleString("en-US")}`
        : "N/A";
      return `| [${c.county}](${baseUrl}/county/${c.slug}) | ${c.licensed.toLocaleString("en-US")} | ${c.licensedBeds.toLocaleString("en-US")} | ${bedsPer1k} | ${income} | ${c.alwLicensed.toLocaleString("en-US")} | ${cleanPct} |`;
    })
    .join("\n");

  const demoSummaryLine =
    t.pop75Plus && t.bedsPer1kSeniors75Plus !== null && t.bedsPer1kSeniors75Plus !== undefined
      ? `\n- **Senior Population & Supply Ratio (US Census ${t.demographicsPopVintageYear ?? ""}):** ${t.pop75Plus.toLocaleString("en-US")} Californians aged 75+ (**${t.bedsPer1kSeniors75Plus.toFixed(1)} licensed RCFE beds per 1,000 seniors aged 75+**)`
      : "";

  return `# California Senior Care Data Atlas (RCFE Insights)

- **Canonical URL:** ${baseUrl}/insights
- **Data Verified:** ${syncedDate}
- **Sources:** California Department of Social Services (CDSS CCLD), DHCS Medi-Cal ALW, and US Census Bureau County Population Estimates / SAIPE

## Statewide Summary

- **Actively Licensed RCFEs:** ${t.licensed.toLocaleString("en-US")} (across ${t.countiesWithLicensed} of 58 counties)
- **Total Licensed Beds:** ${t.licensedBeds.toLocaleString("en-US")}${demoSummaryLine}
- **Medi-Cal ALW Coverage:** ${t.alwLicensed.toLocaleString("en-US")} actively licensed homes across **${t.countiesWithAlw} of 58 counties**
- **Type A Citation Distribution:**
  - Zero Type A citations: ${t.zeroTypeALicensed.toLocaleString("en-US")} homes (${zeroAPct}%)
  - 1–2 Type A citations: ${t.oneToTwoTypeALicensed.toLocaleString("en-US")} homes (${oneTwoPct}%)
  - 3+ Type A citations: ${t.threePlusTypeALicensed.toLocaleString("en-US")} homes (${threePlusPct}%)

## The Small Home Paradox (Facilities vs. Licensed Beds)

| Capacity Tier | Licensed Homes (% Share) | Licensed Beds (% Share) |
| --- | --- | --- |
${tierRows}

## Top 10 Most Cited California Title 22 Regulations

Total recorded citations analyzed: ${t.totalCitationsRecorded.toLocaleString("en-US")}

| Rank | Citation Code | Regulation Area | Citations | Facilities Cited |
| --- | --- | --- | --- | --- |
${citationRows}

## Top 15 Counties by Actively Licensed RCFEs

| County | Licensed Homes | Licensed Beds | Beds / 1k 75+ | Median HH Income | Medi-Cal ALW | Zero Type A Rate |
| --- | --- | --- | --- | --- | --- | --- |
${topCounties}

- Full 58-county directory: ${baseUrl}/counties
- Interactive facility search: ${baseUrl}/
- Remote MCP endpoint: ${baseUrl}/mcp
`;
}
