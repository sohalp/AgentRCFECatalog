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
export const MCP_SERVER_VERSION = "0.6.0";
export const DEFAULT_PUBLIC_BASE_URL = "https://californiaresidentialcarefacility.com";

export const B2B_PREVIEW_ROW_CAP = 5;
export const B2B_PREVIEW_MAX_DAYS = 14;

export type B2bAccessTier = "free_preview" | "pro";

export interface B2bAccessMeta {
  tier: B2bAccessTier;
  preview_cap: number | null;
  total_matching: number;
  returned: number;
  truncated_by_preview: boolean;
  unreturned_rows_count: number;
  unlock_url: string | null;
}

export interface McpToolExecutionTelemetry {
  toolName: string;
  toolCategory: "consumer" | "b2b_intelligence";
  accessTier: "public" | B2bAccessTier;
  totalMatching: number | null;
  returnedCount: number | null;
  truncatedByPreview: boolean;
  unreturnedRowsCount: number;
  b2bIntentFilter: string | null;
  durationMs: number;
  isError: boolean;
}

const MCP_APP_TOOL_META: Record<string, unknown> = {
  ui: {
    resourceUri: RCFE_MCP_APP_URI,
    visibility: ["model", "app"],
  },
  "ui/resourceUri": RCFE_MCP_APP_URI,
};

export interface CreateRcfeMcpServerOptions {
  publicBaseUrl?: string;
  accessTier?: B2bAccessTier;
  onToolCompleted?: (telemetry: McpToolExecutionTelemetry) => void;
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

const QueryRegulatoryChangesInputSchema = {
  county: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .optional()
    .describe("Optional California county name (e.g. 'Placer', 'Sacramento', 'Los Angeles')."),
  event_filter: z
    .enum([
      "all",
      "type_a_increase",
      "status_changed",
      "citations_changed",
      "administrator_changed",
      "capacity_changed",
      "alw_changed",
      "facility_added",
      "clinical_clearance_changed",
    ])
    .default("all")
    .describe("Filter CDSS/DHCS regulatory change events by category."),
  transition_focus: z
    .enum(["any", "newly_licensed", "entered_probation", "closed"])
    .default("any")
    .describe(
      "Optional shorthand filter on license transitions: 'newly_licensed' (Pending->Licensed or newly added Licensed home), 'entered_probation', or 'closed'.",
    ),
  days: z
    .number()
    .int()
    .min(1)
    .max(90)
    .default(14)
    .describe("Lookback window in days (1–90; free preview caps at 14 days, Pro unlocks up to 90 days)."),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(5)
    .describe("Maximum events to return (free preview caps at 5 rows; Pro unlocks up to 100 rows)."),
};

const AnalyzeOperatorPortfolioInputSchema = {
  licensee_query: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .optional()
    .describe(
      "Licensee entity name or substring (e.g. 'OAKMONT', 'BELMONT VILLAGE'). Provide this or cdss_facility_number.",
    ),
  cdss_facility_number: z
    .string()
    .trim()
    .min(7)
    .max(12)
    .optional()
    .describe("Optional 9-digit CDSS Facility Number to resolve its licensee and audit all sister California facilities."),
  include_closed: z
    .boolean()
    .default(true)
    .describe("Include historical Closed facilities operated by this licensee."),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(5)
    .describe("Maximum portfolio facilities to list (free preview caps at 5 rows; Pro unlocks up to 100 rows)."),
};

const AnalyzeCountyMarketInputSchema = {
  counties: z
    .array(z.string().trim().min(2).max(64))
    .max(15)
    .optional()
    .describe("Optional list of specific California counties to compare. Omit to rank across all 58 California counties."),
  rank_by: z
    .enum([
      "underserved_beds_per_1k_75_plus",
      "highest_senior_75_plus_pop",
      "highest_median_income",
      "most_pending_openings",
      "highest_alw_coverage",
      "highest_zero_type_a_rate",
    ])
    .default("underserved_beds_per_1k_75_plus")
    .describe("Market opportunity or compliance ranking metric."),
  min_senior_75_plus_pop: z
    .number()
    .int()
    .nonnegative()
    .default(5000)
    .describe("Minimum 75+ senior population threshold when ranking statewide (default 5,000; ignored if counties[] is specified)."),
  limit: z
    .number()
    .int()
    .min(1)
    .max(58)
    .default(5)
    .describe("Maximum ranked counties to return (free preview caps at 5; Pro unlocks all 58 California counties)."),
};

function buildB2bAccessMeta(params: {
  tier: B2bAccessTier;
  previewCap: number;
  totalMatching: number;
  returned: number;
  extraTruncated?: boolean;
  publicBaseUrl: string;
  toolName: string;
}): B2bAccessMeta {
  const unreturned = Math.max(0, params.totalMatching - params.returned);
  const truncated =
    params.tier === "free_preview" && (unreturned > 0 || Boolean(params.extraTruncated));
  return {
    tier: params.tier,
    preview_cap: params.tier === "free_preview" ? params.previewCap : null,
    total_matching: params.totalMatching,
    returned: params.returned,
    truncated_by_preview: truncated,
    unreturned_rows_count: unreturned,
    unlock_url: truncated
      ? `${params.publicBaseUrl}/pro-access?source=mcp&tool=${encodeURIComponent(params.toolName)}`
      : null,
  };
}

export function createRcfeMcpServer(
  repo: RcfeRepository,
  options: CreateRcfeMcpServerOptions = {},
): McpServer {
  const publicBaseUrl = (options.publicBaseUrl ?? DEFAULT_PUBLIC_BASE_URL).replace(/\/+$/, "");
  const accessTier: B2bAccessTier = options.accessTier ?? "free_preview";
  const reportTelemetry = (t: McpToolExecutionTelemetry): void => {
    try {
      options.onToolCompleted?.(t);
    } catch {
      // Telemetry hooks must never fail MCP tool execution
    }
  };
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
      const startedAt = Date.now();
      if ((args.lat !== undefined) !== (args.lng !== undefined)) {
        reportTelemetry({
          toolName: "search_rcfes",
          toolCategory: "consumer",
          accessTier: "public",
          totalMatching: null,
          returnedCount: 0,
          truncatedByPreview: false,
          unreturnedRowsCount: 0,
          b2bIntentFilter: null,
          durationMs: Date.now() - startedAt,
          isError: true,
        });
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
        reportTelemetry({
          toolName: "search_rcfes",
          toolCategory: "consumer",
          accessTier: "public",
          totalMatching: null,
          returnedCount: 0,
          truncatedByPreview: false,
          unreturnedRowsCount: 0,
          b2bIntentFilter: null,
          durationMs: Date.now() - startedAt,
          isError: true,
        });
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

      reportTelemetry({
        toolName: "search_rcfes",
        toolCategory: "consumer",
        accessTier: "public",
        totalMatching: page.totalMatching,
        returnedCount: page.hits.length,
        truncatedByPreview: false,
        unreturnedRowsCount: 0,
        b2bIntentFilter: null,
        durationMs: Date.now() - startedAt,
        isError: false,
      });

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
      const startedAt = Date.now();
      const normalizedId = normalizeFacilityNumber(cdss_facility_number);
      const profile = await repo.getDetailedFacilityProfile(normalizedId);

      if (!profile) {
        reportTelemetry({
          toolName: "get_facility_profile",
          toolCategory: "consumer",
          accessTier: "public",
          totalMatching: 0,
          returnedCount: 0,
          truncatedByPreview: false,
          unreturnedRowsCount: 0,
          b2bIntentFilter: null,
          durationMs: Date.now() - startedAt,
          isError: true,
        });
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

      reportTelemetry({
        toolName: "get_facility_profile",
        toolCategory: "consumer",
        accessTier: "public",
        totalMatching: 1,
        returnedCount: 1,
        truncatedByPreview: false,
        unreturnedRowsCount: 0,
        b2bIntentFilter: null,
        durationMs: Date.now() - startedAt,
        isError: false,
      });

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
      const startedAt = Date.now();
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

      reportTelemetry({
        toolName: "compare_rcfes",
        toolCategory: "consumer",
        accessTier: "public",
        totalMatching: comparison.facilities.length,
        returnedCount: comparison.facilities.length,
        truncatedByPreview: false,
        unreturnedRowsCount: 0,
        b2bIntentFilter: null,
        durationMs: Date.now() - startedAt,
        isError: false,
      });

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
      const startedAt = Date.now();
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

      reportTelemetry({
        toolName: "get_california_rcfe_stats",
        toolCategory: "consumer",
        accessTier: "public",
        totalMatching: summary.totals.totalFacilities,
        returnedCount: 1,
        truncatedByPreview: false,
        unreturnedRowsCount: 0,
        b2bIntentFilter: null,
        durationMs: Date.now() - startedAt,
        isError: false,
      });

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

  // Tool 5 (B2B Intelligence): Regulatory & Enforcement Change Feed
  server.registerTool(
    "query_regulatory_changes",
    {
      title: "Query California RCFE Regulatory & Enforcement Changes",
      description:
        "Use this when the user asks about recent California RCFE regulatory activity, newly licensed homes (Pending to Licensed), new probation actions, facility closures, recent Type A citation increases, administrator turnover, bed capacity expansions, or Medi-Cal ALW roster changes across California or a specific county. Returns deterministic daily CDSS/DHCS diff events with full summary totals (free preview returns up to 5 events over 14 days).",
      inputSchema: QueryRegulatoryChangesInputSchema,
      annotations: {
        title: "Query California RCFE Regulatory & Enforcement Changes",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (args) => {
      const startedAt = Date.now();
      const intentFilter =
        args.transition_focus !== "any" ? args.transition_focus : args.event_filter;

      if (!repo.getRecentFacilityChanges) {
        reportTelemetry({
          toolName: "query_regulatory_changes",
          toolCategory: "b2b_intelligence",
          accessTier,
          totalMatching: null,
          returnedCount: 0,
          truncatedByPreview: false,
          unreturnedRowsCount: 0,
          b2bIntentFilter: intentFilter,
          durationMs: Date.now() - startedAt,
          isError: true,
        });
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: "Regulatory change feed is unavailable in this server configuration.",
            },
          ],
        };
      }

      const effectiveDays =
        accessTier === "free_preview" ? Math.min(args.days, B2B_PREVIEW_MAX_DAYS) : args.days;
      const effectiveLimit =
        accessTier === "free_preview" ? Math.min(args.limit, B2B_PREVIEW_ROW_CAP) : args.limit;
      const daysTruncated = accessTier === "free_preview" && args.days > B2B_PREVIEW_MAX_DAYS;

      const feed = await repo.getRecentFacilityChanges({
        county: args.county,
        eventFilter: args.event_filter,
        transitionFocus: args.transition_focus,
        days: effectiveDays,
        limit: effectiveLimit,
      });

      const totalMatching = feed.totalMatchingFiltered ?? feed.events.length;
      const access = buildB2bAccessMeta({
        tier: accessTier,
        previewCap: B2B_PREVIEW_ROW_CAP,
        totalMatching,
        returned: feed.events.length,
        extraTruncated: daysTruncated,
        publicBaseUrl,
        toolName: "query_regulatory_changes",
      });

      const payload = {
        kind: "query_regulatory_changes" as const,
        scope_county: feed.county ?? "STATEWIDE CALIFORNIA",
        window_days: feed.days,
        requested_days: args.days,
        event_filter: feed.eventFilter,
        transition_focus: feed.transitionFocus ?? args.transition_focus,
        totals: {
          total_events: feed.totals.totalEvents,
          status_changed: feed.totals.statusChanged,
          citations_changed: feed.totals.citationsChanged,
          type_a_increases: feed.totals.typeAIncreases,
          administrator_changed: feed.totals.administratorChanged,
          capacity_changed: feed.totals.capacityChanged,
          alw_changed: feed.totals.alwChanged,
          facility_added: feed.totals.facilityAdded,
          clinical_clearance_changed: feed.totals.clinicalClearanceChanged,
        },
        access,
        events: feed.events.map((ev) => ({
          detected_at: ev.detectedAt,
          event_type: ev.eventType,
          field_name: ev.fieldName,
          old_value: ev.oldValue,
          new_value: ev.newValue,
          type_a_delta: ev.typeADelta,
          type_b_delta: ev.typeBDelta,
          cdss_facility_number: ev.cdssFacilityNumber,
          facility_name: ev.facilityName,
          city: ev.city,
          county: ev.county,
          license_status: ev.licenseStatus,
          capacity: ev.capacity,
          ...(accessTier === "pro"
            ? {
                licensee: ev.licensee ?? null,
                administrator: ev.administrator ?? null,
                phone: ev.phone ?? null,
              }
            : {}),
          canonical_url: `${publicBaseUrl}/facility/${ev.cdssFacilityNumber}`,
          source_url:
            ev.sourceUrl ??
            `https://www.ccld.dss.ca.gov/carefacilitysearch/FacDetail/${ev.cdssFacilityNumber}`,
        })),
        live_feed_url: `${publicBaseUrl}/changes`,
      };

      reportTelemetry({
        toolName: "query_regulatory_changes",
        toolCategory: "b2b_intelligence",
        accessTier,
        totalMatching,
        returnedCount: feed.events.length,
        truncatedByPreview: access.truncated_by_preview,
        unreturnedRowsCount: access.unreturned_rows_count,
        b2bIntentFilter: intentFilter,
        durationMs: Date.now() - startedAt,
        isError: false,
      });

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

  // Tool 6 (B2B Intelligence): Multi-Facility Operator / Licensee Portfolio Audit
  server.registerTool(
    "analyze_operator_portfolio",
    {
      title: "Audit California RCFE Operator / Licensee Portfolio",
      description:
        "Use this when the user wants to audit all California senior care homes operated by a specific licensee, chain, or parent organization (by licensee name substring or by resolving a 9-digit CDSS Facility Number to its sister facilities). Returns portfolio-wide licensed/probation/closed counts, total licensed beds, aggregate Type A/B citations, counties covered, and risk-prioritized facility records (free preview returns up to 5 facilities).",
      inputSchema: AnalyzeOperatorPortfolioInputSchema,
      annotations: {
        title: "Audit California RCFE Operator / Licensee Portfolio",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (args) => {
      const startedAt = Date.now();
      const intentFilter = args.cdss_facility_number ? "facility_to_portfolio" : "licensee_lookup";

      if (!args.licensee_query && !args.cdss_facility_number) {
        reportTelemetry({
          toolName: "analyze_operator_portfolio",
          toolCategory: "b2b_intelligence",
          accessTier,
          totalMatching: 0,
          returnedCount: 0,
          truncatedByPreview: false,
          unreturnedRowsCount: 0,
          b2bIntentFilter: intentFilter,
          durationMs: Date.now() - startedAt,
          isError: true,
        });
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: "Provide either 'licensee_query' (at least 3 characters) or 'cdss_facility_number' to analyze an operator portfolio.",
            },
          ],
        };
      }

      if (!repo.searchOperatorPortfolio) {
        reportTelemetry({
          toolName: "analyze_operator_portfolio",
          toolCategory: "b2b_intelligence",
          accessTier,
          totalMatching: null,
          returnedCount: 0,
          truncatedByPreview: false,
          unreturnedRowsCount: 0,
          b2bIntentFilter: intentFilter,
          durationMs: Date.now() - startedAt,
          isError: true,
        });
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: "Operator portfolio analysis is unavailable in this server configuration.",
            },
          ],
        };
      }

      const effectiveLimit =
        accessTier === "free_preview" ? Math.min(args.limit, B2B_PREVIEW_ROW_CAP) : args.limit;

      const result = await repo.searchOperatorPortfolio({
        licenseeQuery: args.licensee_query,
        cdssFacilityNumber: args.cdss_facility_number,
        includeClosed: args.include_closed,
        limit: effectiveLimit,
      });

      if (!result) {
        reportTelemetry({
          toolName: "analyze_operator_portfolio",
          toolCategory: "b2b_intelligence",
          accessTier,
          totalMatching: 0,
          returnedCount: 0,
          truncatedByPreview: false,
          unreturnedRowsCount: 0,
          b2bIntentFilter: intentFilter,
          durationMs: Date.now() - startedAt,
          isError: true,
        });
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  error: "OPERATOR_NOT_FOUND",
                  message:
                    "No matching California RCFE licensee portfolio found for the provided facility number or query.",
                },
                null,
                2,
              ),
            },
          ],
        };
      }

      const access = buildB2bAccessMeta({
        tier: accessTier,
        previewCap: B2B_PREVIEW_ROW_CAP,
        totalMatching: result.totalMatching,
        returned: result.facilities.length,
        publicBaseUrl,
        toolName: "analyze_operator_portfolio",
      });

      const payload = {
        kind: "analyze_operator_portfolio" as const,
        query_label: result.queryLabel,
        resolved_from_facility_number: result.resolvedFromFacilityNumber,
        matched_licensees: result.matchedLicensees,
        portfolio_summary: {
          total_facilities: result.summary.totalFacilities,
          licensed_facilities: result.summary.licensedFacilities,
          pending_facilities: result.summary.pendingFacilities,
          probation_facilities: result.summary.probationFacilities,
          closed_facilities: result.summary.closedFacilities,
          total_licensed_beds: result.summary.totalLicensedBeds,
          total_type_a_citations: result.summary.totalTypeACitations,
          total_type_b_citations: result.summary.totalTypeBCitations,
          alw_facilities: result.summary.alwFacilities,
          counties_covered: result.summary.countiesCovered,
        },
        access,
        facilities: result.facilities.map((fac) => ({
          cdss_facility_number: fac.cdssFacilityNumber,
          name: fac.name,
          licensee: fac.licensee,
          city: fac.city,
          county: fac.county,
          license_status: fac.licenseStatus,
          capacity: fac.capacity,
          accepts_alw_medi_cal: fac.acceptsAlwMediCal,
          type_a_citations: fac.typeACitations,
          type_b_citations: fac.typeBCitations,
          substantiated_complaints: fac.substantiatedComplaints,
          last_visit_date: fac.lastVisitDate,
          canonical_url: `${publicBaseUrl}/facility/${fac.cdssFacilityNumber}`,
          source_url: fac.sourceUrl,
        })),
      };

      reportTelemetry({
        toolName: "analyze_operator_portfolio",
        toolCategory: "b2b_intelligence",
        accessTier,
        totalMatching: result.totalMatching,
        returnedCount: result.facilities.length,
        truncatedByPreview: access.truncated_by_preview,
        unreturnedRowsCount: access.unreturned_rows_count,
        b2bIntentFilter: intentFilter,
        durationMs: Date.now() - startedAt,
        isError: false,
      });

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

  // Tool 7 (B2B Intelligence): Multi-County Supply, Demographics & Pipeline Ranking
  server.registerTool(
    "analyze_county_market",
    {
      title: "Rank California County Senior Care Markets",
      description:
        "Use this when the user wants to compare or rank California counties on senior care supply vs. US Census 75+ senior demand (beds per 1,000 seniors 75+), median household income, Pending facility openings pipeline, Medi-Cal ALW saturation, or zero-Type-A compliance rates. Returns statewide benchmarks and ranked county metrics (free preview returns up to 5 counties).",
      inputSchema: AnalyzeCountyMarketInputSchema,
      annotations: {
        title: "Rank California County Senior Care Markets",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async (args) => {
      const startedAt = Date.now();
      const intentFilter = args.rank_by;

      if (!repo.rankCountyMarkets) {
        reportTelemetry({
          toolName: "analyze_county_market",
          toolCategory: "b2b_intelligence",
          accessTier,
          totalMatching: null,
          returnedCount: 0,
          truncatedByPreview: false,
          unreturnedRowsCount: 0,
          b2bIntentFilter: intentFilter,
          durationMs: Date.now() - startedAt,
          isError: true,
        });
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: "County market analysis is unavailable in this server configuration.",
            },
          ],
        };
      }

      const effectiveLimit =
        accessTier === "free_preview" ? Math.min(args.limit, B2B_PREVIEW_ROW_CAP) : args.limit;

      const market = await repo.rankCountyMarkets({
        counties: args.counties,
        rankBy: args.rank_by,
        minSenior75PlusPop: args.min_senior_75_plus_pop,
        limit: effectiveLimit,
      });

      const access = buildB2bAccessMeta({
        tier: accessTier,
        previewCap: B2B_PREVIEW_ROW_CAP,
        totalMatching: market.totalMatching,
        returned: market.counties.length,
        publicBaseUrl,
        toolName: "analyze_county_market",
      });

      const payload = {
        kind: "analyze_county_market" as const,
        rank_by: market.rankBy,
        min_senior_75_plus_pop: market.minSenior75PlusPop,
        statewide_benchmarks: {
          licensed_homes: market.statewideBenchmarks.licensedHomes,
          licensed_beds: market.statewideBenchmarks.licensedBeds,
          pending_homes: market.statewideBenchmarks.pendingHomes,
          alw_licensed_homes: market.statewideBenchmarks.alwLicensedHomes,
          zero_type_a_rate_pct: market.statewideBenchmarks.zeroTypeARatePct,
          pop_75_plus: market.statewideBenchmarks.pop75Plus,
          beds_per_1k_seniors_75_plus: market.statewideBenchmarks.bedsPer1kSeniors75Plus,
        },
        access,
        counties: market.counties.map((row) => ({
          rank: row.rank,
          county: row.county,
          licensed_homes: row.licensedHomes,
          licensed_beds: row.licensedBeds,
          pending_homes: row.pendingHomes,
          probation_homes: row.probationHomes,
          alw_licensed_homes: row.alwLicensedHomes,
          zero_type_a_rate_pct: row.zeroTypeARatePct,
          pop_75_plus: row.pop75Plus,
          pop_85_plus: row.pop85Plus,
          median_household_income: row.medianHouseholdIncome,
          beds_per_1k_seniors_75_plus: row.bedsPer1kSeniors75Plus,
          county_url: `${publicBaseUrl}/county/${row.slug}`,
        })),
        data_atlas_url: `${publicBaseUrl}/insights`,
      };

      reportTelemetry({
        toolName: "analyze_county_market",
        toolCategory: "b2b_intelligence",
        accessTier,
        totalMatching: market.totalMatching,
        returnedCount: market.counties.length,
        truncatedByPreview: access.truncated_by_preview,
        unreturnedRowsCount: access.unreturned_rows_count,
        b2bIntentFilter: intentFilter,
        durationMs: Date.now() - startedAt,
        isError: false,
      });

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

  // Prompt 4 (B2B): Newly licensed RCFEs & county market supply brief
  server.prompt(
    "find_newly_licensed_rcfes_by_county",
    "Pull newly licensed California RCFEs (Pending -> Licensed) and county senior-housing supply metrics for a target county.",
    {
      county: z.string().min(2).describe("California county name (e.g. Sacramento, Placer, Orange)"),
      days: z.string().optional().describe("Lookback window in days (default '14')"),
    },
    async ({ county, days }) => {
      const lookback = days?.trim() || "14";
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Call query_regulatory_changes with county="${county}", transition_focus="newly_licensed", days=${lookback} and analyze_county_market with counties=["${county}"]. Summarize the newly licensed homes with CDSS facility numbers, capacities, canonical_url, and official CDSS source_url, note the county's beds per 1,000 seniors 75+ vs. California statewide benchmark, and mention if additional matching events are available via the unlock_url.`,
            },
          },
        ],
      };
    },
  );

  return server;
}
