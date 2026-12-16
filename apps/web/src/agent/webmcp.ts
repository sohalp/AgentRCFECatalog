export interface WebMcpToolContract {
  name: string;
  description: string;
  readOnly: boolean;
  endpoint: string;
  method: "GET";
  inputSchema: Record<string, unknown>;
}

export function buildSearchWebMcpContracts(baseUrl: string): WebMcpToolContract[] {
  return [
    {
      name: "search_rcfes",
      description:
        "Search California RCFEs by city/ZIP/county/radius, bed capacity, zero Type A citations, and Medi-Cal ALW status.",
      readOnly: true,
      endpoint: `${baseUrl}/api/v1/facilities`,
      method: "GET",
      inputSchema: {
        type: "object",
        properties: {
          q: { type: "string" },
          city: { type: "string" },
          county: { type: "string" },
          zip: { type: "string" },
          radius_miles: { type: "number", minimum: 1, maximum: 100 },
          max_capacity: { type: "integer", minimum: 1 },
          zero_type_a: { type: "boolean" },
          alw_only: { type: "boolean" },
          license_status: { type: "string", default: "Licensed" },
          limit: { type: "integer", minimum: 1, maximum: 50, default: 10 },
        },
      },
    },
  ];
}

export function buildFacilityWebMcpContracts(
  baseUrl: string,
  cdssFacilityNumber: string,
): WebMcpToolContract[] {
  return [
    {
      name: "get_facility_profile",
      description: `Fetch verified CDSS licensing, Title 22 citation notes, and Medi-Cal ALW data for facility ${cdssFacilityNumber}.`,
      readOnly: true,
      endpoint: `${baseUrl}/api/v1/facilities/${cdssFacilityNumber}`,
      method: "GET",
      inputSchema: {
        type: "object",
        properties: {
          cdss_facility_number: { type: "string", const: cdssFacilityNumber },
        },
        required: ["cdss_facility_number"],
      },
    },
  ];
}

/**
 * Progressive WebMCP registration script for browser-native agents (Chrome 149+ WebMCP API).
 * Safely no-ops on standard browsers with zero external runtime dependencies.
 */
export function buildWebMcpBootstrapScript(contracts: WebMcpToolContract[]): string {
  const serialized = JSON.stringify(contracts).replace(/</g, "\\u003c");
  return `(function(){if(typeof navigator==="undefined"||!navigator.modelContext||typeof navigator.modelContext.registerTool!=="function")return;var tools=${serialized};tools.forEach(function(t){try{navigator.modelContext.registerTool({name:t.name,description:t.description,inputSchema:t.inputSchema,execute:async function(args){var u=new URL(t.endpoint,window.location.origin);if(args&&t.name==="search_rcfes"){Object.keys(args).forEach(function(k){if(args[k]!==undefined&&args[k]!==null&&args[k]!=="")u.searchParams.set(k,String(args[k]));});}var r=await fetch(u.toString(),{headers:{Accept:"application/json"}});return await r.json();}});}catch(_){}});})();`;
}
