/**
 * Model Context Protocol (MCP) Server Card (SEP-2127)
 * Served at both `/.well-known/mcp/server-card.json` and `/.well-known/mcp.json`
 * so MCP clients and registries can auto-discover the remote Streamable HTTP endpoint.
 */
export function buildMcpServerCard(baseUrl: string): Record<string, unknown> {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    name: "com.californiaresidentialcarefacility/california-rcfe-catalog",
    title: "California RCFE Catalog",
    version: "0.6.0",
    description:
      "Public, deterministic Model Context Protocol server covering all 13,380+ California Residential Care Facilities for the Elderly (RCFEs) with daily CDSS licensing records, Title 22 Type A/B citations, PostGIS radius search, DHCS Medi-Cal Assisted Living Waiver (ALW) eligibility, daily CDSS regulatory change diffs, multi-home operator audits, county senior-market benchmarks, and interactive MCP Apps UI widgets.",
    websiteUrl: cleanBase,
    repository: {
      type: "git",
      url: "https://github.com/sohalp/AgentRCFECatalog",
    },
    remotes: [
      {
        type: "streamable-http",
        url: `${cleanBase}/mcp`,
        supportedProtocolVersions: ["2025-06-18", "2025-03-26"],
      },
    ],
    _meta: {
      "com.californiaresidentialcarefacility/discovery": {
        apiCatalog: `${cleanBase}/.well-known/api-catalog`,
        agentCard: `${cleanBase}/.well-known/agent-card.json`,
        llmsTxt: `${cleanBase}/llms.txt`,
        openApi: `${cleanBase}/openapi.json`,
        sitemap: `${cleanBase}/sitemap.xml`,
        privacyPolicyUrl: `${cleanBase}/privacy`,
        termsOfServiceUrl: `${cleanBase}/terms`,
        supportUrl: `${cleanBase}/support`,
        mcpAppsUi: true,
        authentication: "none (public read-only California state data)",
      },
    },
  };
}
