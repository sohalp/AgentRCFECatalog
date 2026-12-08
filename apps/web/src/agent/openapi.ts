export function buildOpenApiSpec(baseUrl: string): Record<string, unknown> {
  return {
    openapi: "3.1.0",
    info: {
      title: "California RCFE Catalog API",
      version: "0.1.0",
      description:
        "Deterministic REST API for California Residential Care Facilities for the Elderly (RCFEs), combining daily CDSS CCLD licensing/compliance records, DHCS Medi-Cal ALW rosters, and PostGIS geospatial radius queries.",
      license: {
        name: "Public California State Data Attribution (CDSS / DHCS)",
      },
    },
    servers: [{ url: baseUrl, description: "Active server" }],
    paths: {
      "/api/v1/facilities": {
        get: {
          operationId: "searchFacilities",
          summary: "Search California RCFEs with geospatial, capacity, ALW, and citation filters",
          parameters: [
            { name: "q", in: "query", schema: { type: "string" }, description: "Facility name, licensee, or address substring" },
            { name: "county", in: "query", schema: { type: "string" }, description: "California county (e.g. Placer, Sacramento)" },
            { name: "city", in: "query", schema: { type: "string" }, description: "California city (used as radius center if radius_miles is set)" },
            { name: "zip", in: "query", schema: { type: "string", pattern: "^\\d{5}(-\\d{4})?$" }, description: "5-digit CA ZIP code" },
            { name: "lat", in: "query", schema: { type: "number", minimum: 32, maximum: 43 } },
            { name: "lng", in: "query", schema: { type: "number", minimum: -125, maximum: -114 } },
            { name: "radius_miles", in: "query", schema: { type: "number", exclusiveMinimum: 0, maximum: 100 } },
            {
              name: "facility_type",
              in: "query",
              schema: {
                type: "string",
                enum: [
                  "RCFE_SMALL_BOARD_AND_CARE",
                  "RCFE_ASSISTED_LIVING",
                  "RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY",
                ],
              },
            },
            {
              name: "license_status",
              in: "query",
              schema: {
                type: "string",
                enum: ["Licensed", "Pending", "Closed", "Probation", "Unlicensed", "Unknown", "ALL"],
                default: "Licensed",
              },
            },
            { name: "min_capacity", in: "query", schema: { type: "integer", minimum: 0 } },
            { name: "max_capacity", in: "query", schema: { type: "integer", minimum: 1 } },
            { name: "alw_only", in: "query", schema: { type: "boolean" } },
            { name: "zero_type_a", in: "query", schema: { type: "boolean" } },
            { name: "max_type_b", in: "query", schema: { type: "integer", minimum: 0 } },
            {
              name: "sort_by",
              in: "query",
              schema: {
                type: "string",
                enum: ["distance", "cleanest_compliance", "capacity_asc", "capacity_desc", "name"],
              },
            },
            { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 50, default: 20 } },
            { name: "offset", in: "query", schema: { type: "integer", minimum: 0, default: 0 } },
          ],
          responses: {
            "200": {
              description: "Paginated search results with canonical facility objects",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["total_matching", "returned", "limit", "offset", "results"],
                    properties: {
                      total_matching: { type: "integer" },
                      returned: { type: "integer" },
                      limit: { type: "integer" },
                      offset: { type: "integer" },
                      search_center: { type: ["object", "null"] },
                      results: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            distance_miles: { type: ["number", "null"] },
                            facility: { $ref: "#/components/schemas/CanonicalFacility" },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            "400": { description: "Invalid query parameters" },
          },
        },
      },
      "/api/v1/facilities/{cdss_facility_number}": {
        get: {
          operationId: "getFacilityProfile",
          summary: "Get detailed canonical profile, inspections, complaints, and warnings for one facility",
          parameters: [
            {
              name: "cdss_facility_number",
              in: "path",
              required: true,
              schema: { type: "string", pattern: "^\\d{9}$" },
            },
          ],
          responses: {
            "200": {
              description: "Detailed facility dossier",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["status_warning", "facility", "recent_inspections", "recent_complaints"],
                    properties: {
                      status_warning: { type: ["string", "null"] },
                      facility: { $ref: "#/components/schemas/CanonicalFacility" },
                      recent_inspections: { type: "array", items: { type: "object" } },
                      recent_complaints: { type: "array", items: { type: "object" } },
                    },
                  },
                },
              },
            },
            "404": { description: "Facility not found" },
          },
        },
      },
      "/api/v1/stats": {
        get: {
          operationId: "getCatalogStats",
          summary: "Get statewide or county-level California RCFE counts and last sync freshness",
          parameters: [
            { name: "county", in: "query", schema: { type: "string" }, description: "Optional California county name" },
          ],
          responses: {
            "200": {
              description: "Catalog totals and last CDSS sync timestamp",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["scope", "totals", "last_cdss_sync_at"],
                    properties: {
                      scope: { type: "string" },
                      last_cdss_sync_at: { type: ["string", "null"] },
                      totals: { type: "object" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    components: {
      schemas: {
        CanonicalFacility: {
          type: "object",
          required: [
            "cdss_facility_number",
            "name",
            "license_status",
            "facility_type",
            "accepts_alw_medi_cal",
            "can_route_paid_leads",
            "location",
            "compliance_summary_reported",
            "provenance",
          ],
          properties: {
            cdss_facility_number: { type: "string", pattern: "^\\d{9}$" },
            name: { type: "string" },
            license_status: { type: "string" },
            license_effective_date: { type: ["string", "null"] },
            closed_date: { type: ["string", "null"] },
            facility_type: { type: "string" },
            capacity: { type: ["integer", "null"] },
            accepts_alw_medi_cal: { type: "boolean" },
            can_route_paid_leads: { type: "boolean" },
            location: { type: "object" },
            compliance_summary_reported: { type: "object" },
            compliance_summary_3yr_complaints: { type: "object" },
            provenance: {
              type: "object",
              required: ["source_url", "dataset_source", "last_verified_at"],
              properties: {
                source_url: { type: "string", format: "uri" },
                dataset_source: { type: "string" },
                last_verified_at: { type: "string", format: "date-time" },
              },
            },
          },
        },
      },
    },
  };
}
