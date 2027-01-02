/**
 * Agent-to-Agent (A2A) Protocol Agent Card
 * Served at `/.well-known/agent-card.json` (and legacy `/.well-known/agent.json`)
 * so A2A-compatible agent networks (Gemini, Copilot, LangGraph, CrewAI, enterprise routers)
 * can discover California RCFE Catalog's deterministic read-only compliance capabilities.
 */
export function buildAgentCard(baseUrl: string): Record<string, unknown> {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return {
    name: "California RCFE Catalog",
    description:
      "Public, deterministic California senior care licensing and compliance service covering all 13,380+ Residential Care Facilities for the Elderly (RCFEs) synced daily from CDSS CCLD and DHCS Medi-Cal Assisted Living Waiver (ALW) rosters.",
    url: `${cleanBase}/mcp`,
    version: "0.6.0",
    documentationUrl: `${cleanBase}/llms.txt`,
    provider: {
      organization: "California RCFE Catalog",
      url: cleanBase,
    },
    capabilities: {
      streaming: false,
      pushNotifications: false,
      stateTransitionHistory: false,
      extensions: [
        {
          uri: "https://modelcontextprotocol.io/specification/2025-06-18",
          description: "Streamable HTTP Remote MCP Server with interactive MCP Apps UI widgets (SEP-1865).",
          required: false,
        },
      ],
    },
    defaultInputModes: ["application/json", "text/plain"],
    defaultOutputModes: ["application/json", "text/markdown", "text/html"],
    authentication: {
      schemes: ["none"],
    },
    skills: [
      {
        id: "search_rcfes",
        name: "Search California Senior Care Homes",
        description:
          "Filter 13,380+ California RCFEs by city, ZIP, county, PostGIS radius, bed capacity (1–6 bed board-and-care vs. 7+ assisted living), license status, zero Type A citations, and Medi-Cal ALW eligibility.",
        tags: ["california", "senior-care", "rcfe", "assisted-living", "board-and-care", "cdss", "medi-cal-alw"],
        examples: [
          "Find licensed 6-bed board-and-care homes within 10 miles of Rocklin, CA with zero Type A citations.",
          "Which licensed assisted living homes in Sacramento County accept Medi-Cal ALW?",
        ],
      },
      {
        id: "get_facility_profile",
        name: "Audit Facility Compliance Dossier",
        description:
          "Inspect any California RCFE by 9-digit CDSS Facility Number for active/probation/closed status warnings, deterministic Title 22 plain-English citation notes, inspection visits, and official CDSS source links.",
        tags: ["cdss", "title-22", "compliance", "inspection", "safety"],
        examples: [
          "Check California RCFE 312700311 — is it actively licensed and what Title 22 citations does it have?",
        ],
      },
      {
        id: "compare_rcfes",
        name: "Compare Facilities Side by Side",
        description:
          "Deterministically compare 2 to 5 California RCFEs across license status, capacity, Medi-Cal ALW participation, Type A/B citations, substantiated complaints, and last CDSS inspection date.",
        tags: ["comparison", "shortlist", "compliance"],
        examples: ["Compare California RCFEs 312700311 and 347000111 side by side on safety and ALW status."],
      },
      {
        id: "get_california_rcfe_stats",
        name: "California Statewide & County Senior Care Statistics",
        description:
          "Retrieve live statewide or county-level counts of licensed, pending, probation, and closed RCFEs, small-home vs. assisted-living shares, and Medi-Cal ALW coverage.",
        tags: ["statistics", "california-counties", "data-atlas"],
        examples: ["How many actively licensed RCFEs and Medi-Cal ALW homes are in Placer County?"],
      },
      {
        id: "query_regulatory_changes",
        name: "Query CDSS Regulatory & Enforcement Changes",
        description:
          "Track daily CDSS/DHCS diffs including newly licensed RCFEs (Pending -> Licensed), probation actions, closures, Type A citation increases, and administrator changes.",
        tags: ["regulatory-changes", "enforcement", "newly-licensed", "probation", "cdss"],
        examples: [
          "Show newly licensed California RCFEs in Sacramento or Placer County over the last 14 days.",
        ],
      },
      {
        id: "analyze_operator_portfolio",
        name: "Audit Multi-Home Operator & Licensee Portfolio",
        description:
          "Roll up all California senior care homes operated by a licensee entity or sister facilities of a specific CDSS license number with risk-prioritized probation and citation totals.",
        tags: ["operator-audit", "licensee", "underwriting", "compliance"],
        examples: [
          "Audit all California senior care homes operated by Oakmont and summarize their Type A citations.",
        ],
      },
      {
        id: "analyze_county_market",
        name: "Rank California County Senior Care Markets",
        description:
          "Compare and rank California counties on licensed beds per 1,000 seniors 75+, US Census 75+ population, median household income, Pending pipeline, and Medi-Cal ALW coverage.",
        tags: ["market-analysis", "demographics", "census-75-plus", "county-ranking"],
        examples: [
          "Which 5 California counties with at least 10,000 seniors 75+ have the fewest assisted living beds per 1,000 seniors?",
        ],
      },
    ],
    links: {
      mcpEndpoint: `${cleanBase}/mcp`,
      mcpServerCard: `${cleanBase}/.well-known/mcp/server-card.json`,
      openApi: `${cleanBase}/openapi.json`,
      apiCatalog: `${cleanBase}/.well-known/api-catalog`,
      privacyPolicy: `${cleanBase}/privacy`,
      termsOfService: `${cleanBase}/terms`,
      support: `${cleanBase}/support`,
    },
  };
}
