/**
 * RFC 9727 API Catalog (`/.well-known/api-catalog`)
 * Served as `application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"`
 * so API clients, code-gen tools, and autonomous agents discover both the REST API
 * and Remote Streamable HTTP MCP Server from one standard IETF well-known URI.
 */
export function buildApiCatalog(baseUrl: string): Record<string, unknown> {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return {
    linkset: [
      {
        anchor: `${cleanBase}/api/v1/facilities`,
        "service-desc": [
          {
            href: `${cleanBase}/openapi.json`,
            type: "application/openapi+json",
          },
        ],
        "service-doc": [
          {
            href: `${cleanBase}/llms.txt`,
            type: "text/plain",
          },
        ],
        status: [
          {
            href: `${cleanBase}/health`,
            type: "application/json",
          },
        ],
      },
      {
        anchor: `${cleanBase}/mcp`,
        "service-desc": [
          {
            href: `${cleanBase}/.well-known/mcp/server-card.json`,
            type: "application/json",
          },
        ],
        "service-doc": [
          {
            href: `${cleanBase}/llms-full.txt`,
            type: "text/plain",
          },
        ],
        status: [
          {
            href: `${cleanBase}/health`,
            type: "application/json",
          },
        ],
      },
    ],
  };
}
