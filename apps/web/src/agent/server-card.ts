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
    version: "0.4.1",
    description:
      "Public, deterministic Model Context Protocol server covering all 13,364+ California Residential Care Facilities for the Elderly (RCFEs) with daily CDSS licensing records, Title 22 Type A/B citations, PostGIS radius search, and DHCS Medi-Cal Assisted Living Waiver (ALW) eligibility.",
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
        llmsTxt: `${cleanBase}/llms.txt`,
        openApi: `${cleanBase}/openapi.json`,
        sitemap: `${cleanBase}/sitemap.xml`,
        authentication: "none (public read-only California state data)",
      },
    },
  };
}
