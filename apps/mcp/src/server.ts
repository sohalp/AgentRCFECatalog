import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  FacilityTypeSchema,
  LicenseStatusSchema,
  normalizeFacilityNumber,
} from "@rcfe/shared";
import { z } from "zod";
import { CALIFORNIA_RCFE_REGULATIONS_GUIDE } from "./guide.js";
import type { RcfeRepository } from "./repository.js";
import {
  RCFE_MCP_APP_HTML,
  RCFE_MCP_APP_MIME_TYPE,
  RCFE_MCP_APP_URI,
} from "./ui/generated-app-html.js";

export const MCP_SERVER_NAME = "california-rcfe-catalog";
export const MCP_SERVER_VERSION = "0.5.0";
export const DEFAULT_PUBLIC_BASE_URL = "https://californiaresidentialcarefacility.com";

const MCP_APP_TOOL_META: Record<string, unknown> = {
  ui: {
    resourceUri: RCFE_MCP_APP_URI,
    visibility: ["model", "app"],
  },
  "ui/resourceUri": RCFE_MCP_APP_URI,
};

export interface CreateRcfeMcpServerOptions {
  publicBaseUrl?: string;
}

const SearchRcfesInputSchema = {
  query: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .optional()
    .describe("Optional substring match against facility name, licensee, or street address."),
  county: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .optional()
    .describe("California county name (e.g. 'Placer', 'Sacramento', 'Orange')."),
  city: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .optional()
    .describe(
      "California city name (e.g. 'Rocklin'). When combined with radius_miles, searches within that radius around the city center; otherwise filters strictly to that city.",
    ),
  zip: z
    .string()
    .trim()
    .regex(/^\d{5}(-\d{4})?$/)
    .optional()
    .describe(
      "5-digit California ZIP code (e.g. '95765'). When combined with radius_miles, searches within that radius around the ZIP center; otherwise filters strictly to that ZIP.",
    ),
  lat: z.number().min(32).max(43).optional().describe("Latitude in California (requires lng & radius_miles)."),
  lng: z.number().min(-125).max(-114).optional().describe("Longitude in California (requires lat & radius_miles)."),
  radius_miles: z
    .number()
    .positive()
    .max(100)
    .optional()
    .describe("Search radius in miles (use with lat+lng, zip, or city)."),
  facility_type: FacilityTypeSchema.optional().describe(
    "Filter by classification: RCFE_SMALL_BOARD_AND_CARE (1-6 beds), RCFE_ASSISTED_LIVING (7+ beds), or RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY.",
  ),
  license_status: z
    .union([LicenseStatusSchema, z.literal("ALL")])
    .default("Licensed")
    .describe("CDSS license status filter. Defaults to 'Licensed'. Use 'ALL' to include Closed/Pending/Probation."),
  min_capacity: z.number().int().nonnegative().optional().describe("Minimum licensed bed capacity."),
  max_capacity: z.number().int().positive().optional().describe("Maximum licensed bed capacity (e.g. 6 for board-and-care)."),
  alw_only: z
    .boolean()
    .optional()
    .describe("If true, return only facilities accepting California Medi-Cal Assisted Living Waiver (ALW)."),
  zero_type_a: z
    .boolean()
    .optional()
    .describe("If true, return only facilities with 0 reported Type A (immediate risk) citations."),
  max_type_b: z
    .number()
    .int()
    .nonnegative()
    .optional()
    .describe("Maximum reported Type B (indirect risk) citations."),
  dementia_only: z
    .boolean()
    .optional()
    .describe("If true, return only facilities with verified CDSS Dementia / Memory Care clearance (code 983 or explicit CDSS clearance)."),
  hospice_only: z
    .boolean()
    .optional()
    .describe("If true, return only facilities with a verified CDSS Hospice Waiver."),
  non_ambulatory_only: z
    .boolean()
    .optional()
    .describe("If true, return only facilities with verified CDSS non-ambulatory bed clearance (> 0 beds)."),
  sort_by: z
    .enum(["distance", "cleanest_compliance", "capacity_asc", "capacity_desc", "name"])
    .optional()
    .describe("Sort order. Defaults to 'distance' when radius_miles is used, otherwise 'name'."),
  limit: z.number().int().min(1).max(50).default(10).describe("Maximum results to return (1-50, default 10)."),
  offset: z.number().int().min(0).default(0).describe("Pagination offset (default 0)."),
};

const GetFacilityProfileInputSchema = {
  cdss_facility_number: z
    .string()
    .trim()
    .min(7)
    .max(12)
    .describe("9-digit California CDSS Facility Number (e.g. '312700311')."),
};

const CompareRcfesInputSchema = {
  cdss_facility_numbers: z
    .array(z.string().trim().min(7).max(12))
    .min(2)
    .max(5)
    .describe("Array of 2 to 5 California 9-digit CDSS Facility Numbers to compare side-by-side."),
};

const GetStatsInputSchema = {
  county: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .optional()
    .describe("Optional California county name (e.g. 'Placer'). Omit for statewide California totals."),
};

export function createRcfeMcpServer(
  repo: RcfeRepository,
  options: CreateRcfeMcpServerOptions = {},
): McpServer {
  const publicBaseUrl = (options.publicBaseUrl ?? DEFAULT_PUBLIC_BASE_URL).replace(/\/+$/, "");
  const server = new McpServer({
    name: MCP_SERVER_NAME,
    version: MCP_SERVER_VERSION,
  });

  // Tool 1: Multi-constraint California RCFE search
  server.registerTool(
    "search_rcfes",
    {
      title: "Search California Senior Care Homes (RCFEs)",
      description:
        "Use this when the user wants to find, filter, or check California senior care homes, assisted living facilities, small board-and-care homes (1–6 beds), memory care, CCRCs, or Medi-Cal Assisted Living Waiver (ALW) homes by city, county, ZIP code, radius, bed capacity, license status, or Title 22 citation history. Queries live CDSS Community Care Licensing and DHCS ALW records and returns canonical_url (interactive compliance dossier) and provenance.source_url (official CDSS record) for every match.",
      inputSchema: SearchRcfesInputSchema,
      annotations: {
        title: "Search California Senior Care Homes (RCFEs)",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
      _meta: MCP_APP_TOOL_META,
    },
    async (args) => {
      if ((args.lat !== undefined) !== (args.lng !== undefined)) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: "Invalid coordinates: both 'lat' and 'lng' must be provided together.",
            },
          ],
        };
      }
      if (args.lat !== undefined && args.radius_miles === undefined) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: "Invalid geospatial query: 'radius_miles' is required when searching by 'lat' and 'lng'.",
            },
          ],
        };
      }

      const page = await repo.searchFacilitiesPage({
        query: args.query,
        county: args.county,
        city: args.city,
        zip: args.zip,
        lat: args.lat,
        lng: args.lng,
        radiusMiles: args.radius_miles,
        facilityType: args.facility_type,
        licenseStatus: args.license_status,
        minCapacity: args.min_capacity,
        maxCapacity: args.max_capacity,
        alwOnly: args.alw_only,
        zeroTypeA: args.zero_type_a,
        maxTypeB: args.max_type_b,
        dementiaOnly: args.dementia_only,
        hospiceOnly: args.hospice_only,
        nonAmbulatoryOnly: args.non_ambulatory_only,
        sortBy: args.sort_by,
        limit: args.limit,
        offset: args.offset,
      });

      const payload = {
        kind: "search_rcfes" as const,
        total_matching: page.totalMatching,
        returned: page.hits.length,
        limit: page.limit,
        offset: page.offset,
        search_center: page.searchCenter,
        results: page.hits.map((h) => ({
          distance_miles: h.distanceMiles,
          canonical_url: `${publicBaseUrl}/facility/${h.facility.cdss_facility_number}`,
          markdown_url: `${publicBaseUrl}/facility/${h.facility.cdss_facility_number}.md`,
          facility: h.facility,
        })),
      };

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(payload, null, 2),
          },
        ],
        structuredContent: payload,
      };
    },
  );

  // Tool 2: Full single-facility profile + inspection/complaint history
  server.registerTool(
    "get_facility_profile",
    {
      title: "Inspect California RCFE Compliance Dossier",
      description:
        "Use this when the user asks for the license status, probation or closure warnings, Title 22 Type A/B citations, plain-English citation explanations, dated CDSS inspection visits, complaint breakdown, or Medi-Cal ALW status of a specific California RCFE by its 9-digit CDSS Facility Number (works for Licensed, Probation, Pending, and Closed facilities).",
      inputSchema: GetFacilityProfileInputSchema,
      annotations: {
        title: "Inspect California RCFE Compliance Dossier",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
      _meta: MCP_APP_TOOL_META,
    },
    async ({ cdss_facility_number }) => {
      const normalizedId = normalizeFacilityNumber(cdss_facility_number);
      const profile = await repo.getDetailedFacilityProfile(normalizedId);

      if (!profile) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  error: "FACILITY_NOT_FOUND",
                  cdss_facility_number: normalizedId,
                  message: `No California RCFE found with CDSS Facility Number ${normalizedId}.`,
                },
                null,
                2,
              ),
            },
          ],
        };
      }

      const payload = {
        kind: "get_facility_profile" as const,
        canonical_url: `${publicBaseUrl}/facility/${profile.facility.cdss_facility_number}`,
        markdown_url: `${publicBaseUrl}/facility/${profile.facility.cdss_facility_number}.md`,
        status_warning: profile.statusWarning,
        facility: profile.facility,
        compliance_signals: profile.complianceSignals ?? null,
        repeat_citations: profile.repeatCitations ?? [],
        operator_portfolio: profile.operatorPortfolio ?? null,
        nearest_hospitals: profile.nearestHospitals ?? [],
        recent_inspections: profile.recentInspections,
        recent_complaints: profile.recentComplaints,
      };

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(payload, null, 2),
          },
        ],
        structuredContent: payload,
      };
    },
  );

  // Tool 3: Deterministic side-by-side comparison of 2-5 facilities
  server.registerTool(
    "compare_rcfes",
    {
      title: "Compare California RCFEs Side by Side",
      description:
        "Use this when the user wants a side-by-side comparison of 2 to 5 California RCFEs (by 9-digit CDSS Facility Numbers) across license status, bed capacity, Medi-Cal ALW eligibility, Type A/B citations, substantiated complaints, last inspection date, and plain-English Title 22 notes.",
      inputSchema: CompareRcfesInputSchema,
      annotations: {
        title: "Compare California RCFEs Side by Side",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
      _meta: MCP_APP_TOOL_META,
    },
    async ({ cdss_facility_numbers }) => {
      const comparison = await repo.compareFacilities(cdss_facility_numbers);

      const summaryRows = comparison.facilities.map((f) => ({
        cdss_facility_number: f.cdss_facility_number,
        name: f.name,
        city: f.location.city,
        county: f.location.county,
        license_status: f.license_status,
        facility_type: f.facility_type,
        capacity: f.capacity,
        accepts_alw_medi_cal: f.accepts_alw_medi_cal,
        can_route_paid_leads: f.can_route_paid_leads,
        type_a_citations: f.compliance_summary_reported.type_a_citations,
        type_b_citations: f.compliance_summary_reported.type_b_citations,
        substantiated_complaints: f.compliance_summary_reported.substantiated_complaints,
        last_visit_date: f.compliance_summary_reported.last_visit_date,
        canonical_url: `${publicBaseUrl}/facility/${f.cdss_facility_number}`,
        source_url: f.provenance.source_url,
      }));

      const matchedIds = comparison.facilities.map((f) => f.cdss_facility_number);
      const shareCompareUrl =
        matchedIds.length > 0
          ? `${publicBaseUrl}/compare?ids=${matchedIds.join(",")}`
          : `${publicBaseUrl}/compare`;

      const payload = {
        kind: "compare_rcfes" as const,
        requested_ids: comparison.requestedIds,
        missing_ids: comparison.missingIds,
        share_compare_url: shareCompareUrl,
        comparison_matrix: summaryRows,
        full_profiles: comparison.facilities,
      };

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(payload, null, 2),
          },
        ],
        structuredContent: payload,
      };
    },
  );

  // Tool 4: Statewide or county-level RCFE catalog stats & freshness
  server.registerTool(
    "get_california_rcfe_stats",
    {
      title: "Get California RCFE Statewide or County Stats",
      description:
        "Use this when the user asks for statewide or county-level California RCFE catalog statistics, including Licensed vs. Probation/Pending/Closed counts, small 1–6 bed board-and-care vs. assisted living breakdowns, Medi-Cal ALW participant counts, and the latest CDSS sync timestamp.",
      inputSchema: GetStatsInputSchema,
      annotations: {
        title: "Get California RCFE Statewide or County Stats",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ county }) => {
      const summary = await repo.getCountyCatalogSummary(county);
      const payload = {
        kind: "get_california_rcfe_stats" as const,
        scope: summary.scopeCounty ? `${summary.scopeCounty} COUNTY, CA` : "STATEWIDE CALIFORNIA",
        last_cdss_sync_at: summary.lastSuccessfulSyncAt,
        totals: {
          total_facilities: summary.totals.totalFacilities,
          licensed: summary.totals.licensed,
          licensed_beds: summary.totals.licensedBeds ?? null,
          probation: summary.totals.probation,
          pending: summary.totals.pending,
          closed: summary.totals.closed,
          licensed_small_board_and_care_6_or_fewer_beds: summary.totals.smallBoardAndCareLicensed,
          licensed_assisted_living_7_plus_beds: summary.totals.assistedLivingLicensed,
          licensed_ccrc: summary.totals.ccrcLicensed,
          alw_participants_all_statuses: summary.totals.alwParticipants,
          alw_participants_licensed: summary.totals.alwLicensed,
          geocoded_facilities: summary.totals.geocoded,
        },
        demographics: summary.demographics
          ? {
              pop_vintage_year: summary.demographics.popVintageYear,
              income_vintage_year: summary.demographics.incomeVintageYear,
              total_population: summary.demographics.totalPopulation,
              pop_65_plus: summary.demographics.pop65Plus,
              pop_75_plus: summary.demographics.pop75Plus,
              pop_85_plus: summary.demographics.pop85Plus,
              median_household_income: summary.demographics.medianHouseholdIncome,
              beds_per_1k_seniors_75_plus: summary.demographics.bedsPer1kSeniors75Plus,
              senior_75_plus_share_pct: summary.demographics.senior75PlusSharePct,
            }
          : null,
      };

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(payload, null, 2),
          },
        ],
        structuredContent: payload,
      };
    },
  );

  // Resource 0: Cross-platform MCP Apps Interactive UI (SEP-1865: ChatGPT, Claude, Antigravity)
  server.registerResource(
    "california-rcfe-catalog-app",
    RCFE_MCP_APP_URI,
    {
      title: "California RCFE Catalog Interactive App",
      description:
        "Self-contained California State Style Guide (Oceanside) interactive widget for filtering search results, inspecting Title 22 compliance dossiers, and comparing California RCFEs side by side.",
      mimeType: RCFE_MCP_APP_MIME_TYPE,
      _meta: {
        ui: {
          prefersBorder: false,
        },
      },
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: RCFE_MCP_APP_MIME_TYPE,
          text: RCFE_MCP_APP_HTML,
          _meta: {
            ui: {
              prefersBorder: false,
            },
          },
        },
      ],
    }),
  );

  // Resource 1: California RCFE regulatory guide
  server.resource(
    "california-rcfe-regulations",
    "rcfe://guides/california-regulations",
    {
      description:
        "Authoritative reference explaining California RCFE facility types, license statuses, Type A vs. Type B citations, Medi-Cal ALW, and H&S Code § 1569.47 compliance rules.",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "text/markdown",
          text: CALIFORNIA_RCFE_REGULATIONS_GUIDE,
        },
      ],
    }),
  );

  // Resource 2: Dynamic canonical JSON profile by 9-digit CDSS Facility Number
  server.resource(
    "facility-profile",
    new ResourceTemplate("rcfe://facility/{cdss_facility_number}", { list: undefined }),
    {
      description: "Canonical California RCFE JSON record for a specific 9-digit CDSS Facility Number.",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const rawId = String(variables["cdss_facility_number"] ?? "");
      const normalizedId = normalizeFacilityNumber(rawId);
      const facility = await repo.getCanonicalFacilityByNumber(normalizedId);
      if (!facility) {
        return {
          contents: [
            {
              uri: uri.href,
              mimeType: "application/json",
              text: JSON.stringify({
                error: "FACILITY_NOT_FOUND",
                cdss_facility_number: normalizedId,
              }),
            },
          ],
        };
      }
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(facility, null, 2),
          },
        ],
      };
    },
  );

  // Prompt 1: Guided search for safe small board-and-care homes near a city
  server.prompt(
    "find_safe_board_and_care",
    "Find actively licensed California small board-and-care homes (1–6 beds) near a city with zero Type A immediate-risk citations and compare the top options.",
    {
      city: z.string().min(2).describe("California city name (e.g. Rocklin, Roseville, Walnut Creek)"),
      radius_miles: z.string().optional().describe("Search radius in miles (default '10')"),
      max_capacity: z.string().optional().describe("Maximum licensed beds (default '6')"),
    },
    async ({ city, radius_miles, max_capacity }) => {
      const radius = radius_miles?.trim() || "10";
      const cap = max_capacity?.trim() || "6";
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Use search_rcfes to find actively Licensed California RCFEs within ${radius} miles of ${city}, CA with max_capacity=${cap} and zero_type_a=true (sorted by cleanest_compliance). Then call compare_rcfes on the top 3 matches and present a concise safety comparison table citing each facility's canonical_url and official CDSS provenance.source_url.`,
            },
          },
        ],
      };
    },
  );

  // Prompt 2: Deep safety & Title 22 compliance check for one specific facility
  server.prompt(
    "check_facility_safety_record",
    "Audit a specific California RCFE's license status, probation/closure warnings, Title 22 Type A/B citations, and complaint history.",
    {
      cdss_facility_number: z.string().min(7).describe("9-digit California CDSS Facility Number (e.g. 312700311)"),
    },
    async ({ cdss_facility_number }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Call get_facility_profile for CDSS facility ${cdss_facility_number}. Clearly state whether the facility is Licensed, Pending, On Probation, or Closed, highlight any status_warning, summarize its Type A vs. Type B citations and deterministic Title 22 plain_english_notes, note whether it accepts Medi-Cal ALW, and include both its canonical_url and official CDSS source_url.`,
          },
        },
      ],
    }),
  );

  // Prompt 3: Find Medi-Cal Assisted Living Waiver (ALW) participating RCFEs by county
  server.prompt(
    "find_medi_cal_alw_homes",
    "Find actively licensed California RCFEs accepting the DHCS Medi-Cal Assisted Living Waiver (ALW) in a given county.",
    {
      county: z.string().min(2).describe("California county name (e.g. Sacramento, Los Angeles, Alameda)"),
    },
    async ({ county }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Use get_california_rcfe_stats for county="${county}" and search_rcfes with county="${county}", alw_only=true, license_status="Licensed", sort_by="cleanest_compliance", limit=10. Present the top licensed Medi-Cal ALW homes with capacity, Type A/B citation counts, canonical_url, and official CDSS source_url, noting that California Medi-Cal ALW placements carry zero referral fees.`,
          },
        },
      ],
    }),
  );

  return server;
}
