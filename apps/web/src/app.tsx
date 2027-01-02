import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import {
  resolveFacilityPeerBenchmark,
  type ClaimSubmitterRole,
  type ProAccessChannel,
  type ProAccessRole,
  type ProAccessWtpBand,
} from "@rcfe/db/queries";
import { createRcfeMcpServer, type McpToolExecutionTelemetry } from "@rcfe/mcp/server";
import { normalizeFacilityNumber } from "@rcfe/shared";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { buildAgentCard } from "./agent/agent-card.js";
import { buildApiCatalog } from "./agent/api-catalog.js";
import {
  buildCityJsonLd,
  buildDatasetJsonLd,
  buildFacilityJsonLd,
  buildGuideJsonLd,
  buildWebsiteJsonLd,
} from "./agent/jsonld.js";
import { buildRegulatoryGuides, renderGuideMarkdown } from "./agent/guides.js";
import { renderCompareMarkdown } from "./agent/compare-markdown.js";
import { renderChangesMarkdown } from "./agent/changes-markdown.js";
import { renderInsightsMarkdown } from "./agent/insights-markdown.js";
import { renderSourcesMarkdown } from "./agent/sources-markdown.js";
import {
  renderCityMarkdown,
  renderCountyMarkdown,
  renderFacilityMarkdown,
  renderLlmsFullTxt,
  renderLlmsTxt,
} from "./agent/markdown.js";
import { buildOpenApiSpec } from "./agent/openapi.js";
import { buildMcpServerCard } from "./agent/server-card.js";
import {
  renderCitiesSitemap,
  renderCoreSitemap,
  renderCountiesSitemap,
  renderFacilitiesSitemap,
  renderRobotsTxt,
  renderSitemapIndex,
} from "./agent/sitemaps.js";
import { buildFacilityWebMcpContracts, buildSearchWebMcpContracts } from "./agent/webmcp.js";
import {
  createPostHogTracker,
  extractRequestMeta,
  type AnalyticsTracker,
} from "./analytics/posthog.js";
import { SearchQueryParamsSchema, toFacilitySearchFilter } from "./query-params.js";
import { formatCityDisplayName, slugToCounty, type WebRepository } from "./repository.js";
import { CitiesIndexPage, CityDetailPage } from "./ui/CitiesPage.js";
import { ChangesPage } from "./ui/ChangesPage.js";
import { ClaimPage, type ClaimFormValues } from "./ui/ClaimPage.js";
import { ComparePage } from "./ui/ComparePage.js";
import { CountiesIndexPage, CountyDetailPage } from "./ui/CountiesPage.js";
import { FacilityPage } from "./ui/FacilityPage.js";
import { GuideDetailPage, GuidesIndexPage } from "./ui/GuidesPage.js";
import { HomePage } from "./ui/HomePage.js";
import { InsightsPage } from "./ui/InsightsPage.js";
import { PrivacyPage, SupportPage, TermsPage } from "./ui/LegalPages.js";
import { ProAccessPage, type ProAccessFormValues } from "./ui/ProAccessPage.js";
import { SourcesPage } from "./ui/SourcesPage.js";
import { Layout } from "./ui/Layout.js";
import { MAP_CLIENT_JS } from "./ui/map-client.js";
import { MapExplorerPage } from "./ui/MapExplorerPage.js";
import { CA_FAVICON_SVG } from "./ui/CaIcons.js";
import { DESIGN_SYSTEM_CSS } from "./ui/styles.js";

function prefersMarkdown(acceptHeader: string | undefined): boolean {
  if (!acceptHeader) return false;
  const lower = acceptHeader.toLowerCase();
  if (!lower.includes("text/markdown")) return false;
  if (!lower.includes("text/html")) return true;
  return lower.indexOf("text/markdown") < lower.indexOf("text/html");
}

const SITEMAP_PAGE_SIZE = 2000;

export interface ClaimEmailNotification {
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

export interface CreateWebAppOptions {
  baseUrl?: string;
  analytics?: AnalyticsTracker;
  posthogApiKey?: string;
  posthogHost?: string;
  mcpRegistryAuth?: string;
  openaiAppsChallenge?: string;
  indexNowKey?: string;
  claimWebhookUrl?: string;
  sendClaimEmail?: (notification: ClaimEmailNotification) => Promise<void>;
}

function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const ClaimSubmissionSchema = z.object({
  contact_name: z.string().trim().min(2, "Please enter your full name.").max(120, "Name must be 120 characters or fewer."),
  role: z.enum(["owner", "administrator", "marketing_admissions", "authorized_representative"], {
    errorMap: () => ({ message: "Please select your role at the facility." }),
  }),
  email: z.string().trim().email("Please enter a valid email address.").max(160, "Email must be 160 characters or fewer."),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number.")
    .max(32, "Phone number must be 32 characters or fewer.")
    .refine((v) => v.replace(/\D/g, "").length >= 7, "Please enter a valid phone number with area code."),
  open_beds: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === undefined || v === "" ? null : Number(v)))
    .refine(
      (n) => n === null || (Number.isInteger(n) && n >= 0 && n <= 500),
      "Open beds must be a whole number between 0 and 500.",
    ),
  monthly_rate_range: z
    .string()
    .trim()
    .max(80, "Monthly rate range must be 80 characters or fewer.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  notes: z
    .string()
    .trim()
    .max(1000, "Notes must be 1,000 characters or fewer.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  attestation: z.literal("yes", {
    errorMap: () => ({ message: "Please confirm you are an authorized facility representative." }),
  }),
});

const ProAccessSubmissionSchema = z.object({
  contact_name: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(120, "Name must be 120 characters or fewer."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid work email address.")
    .max(160, "Email must be 160 characters or fewer."),
  organization: z
    .string()
    .trim()
    .max(160, "Organization must be 160 characters or fewer.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  role: z.enum(
    ["vendor", "elder_law", "investor", "discharge_planner", "placement_agency", "operator", "other"],
    {
      errorMap: () => ({ message: "Please select your primary role." }),
    },
  ),
  preferred_channel: z.enum(["mcp", "rest_api", "csv_email_digest"], {
    errorMap: () => ({ message: "Please select your preferred delivery channel." }),
  }),
  wtp_band: z.enum(["under_49", "49_149", "150_plus", "pay_per_export"], {
    errorMap: () => ({ message: "Please select a budget / pricing preference." }),
  }),
  source: z
    .string()
    .trim()
    .max(32)
    .optional()
    .transform((v) => (v && /^[a-z0-9_-]{1,32}$/i.test(v) ? v.toLowerCase() : "direct")),
  source_tool: z
    .string()
    .trim()
    .max(64)
    .optional()
    .transform((v) => (v && /^[a-z0-9_-]{1,64}$/i.test(v) ? v.toLowerCase() : null)),
  use_case_notes: z
    .string()
    .trim()
    .max(1000, "Use case notes must be 1,000 characters or fewer.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

async function hashIpForClaimLimit(ip: string | null): Promise<string | null> {
  if (!ip) return null;
  try {
    const bytes = new TextEncoder().encode(`rcfe-claim-v1:${ip.trim()}`);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return null;
  }
}

function resolveBaseUrl(reqUrl: string, configuredBaseUrl?: string): string {
  if (configuredBaseUrl) return configuredBaseUrl.replace(/\/+$/, "");
  const u = new URL(reqUrl);
  return `${u.protocol}//${u.host}`;
}

function getSafeWaitUntil(c: Context): ((promise: Promise<unknown>) => void) | undefined {
  try {
    const ctx = c.executionCtx;
    if (ctx && typeof ctx.waitUntil === "function") {
      // Preserve `ctx` receiver per Cloudflare Workers best practices (never destructure waitUntil)
      return (p: Promise<unknown>) => ctx.waitUntil(p);
    }
  } catch {
    // Node.js runtime does not define c.executionCtx
  }
  return undefined;
}

export function createWebApp(repo: WebRepository, options: CreateWebAppOptions = {}): Hono {
  const app = new Hono();
  const analytics =
    options.analytics ??
    createPostHogTracker({
      apiKey: options.posthogApiKey,
      host: options.posthogHost,
    });

  // Security headers across all responses + canonical host 301 redirect (www / legacy subdomain -> apex)
  const canonicalOrigin = options.baseUrl ? new URL(options.baseUrl).origin : null;
  const canonicalHost = canonicalOrigin ? new URL(canonicalOrigin).host.toLowerCase() : null;

  app.use("*", async (c, next) => {
    if (canonicalHost && (c.req.method === "GET" || c.req.method === "HEAD")) {
      const reqUrl = new URL(c.req.url);
      const reqHost = reqUrl.host.toLowerCase();
      if (
        reqHost !== canonicalHost &&
        reqHost !== "localhost" &&
        !reqHost.startsWith("localhost:") &&
        !reqHost.startsWith("127.0.0.1") &&
        reqUrl.pathname !== "/.well-known/mcp-registry-auth" &&
        reqUrl.pathname !== "/.well-known/openai-apps-challenge"
      ) {
        return c.redirect(`${canonicalOrigin}${reqUrl.pathname}${reqUrl.search}`, 301);
      }
    }
    await next();
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "strict-origin-when-cross-origin");
    c.header("X-Frame-Options", "DENY");
    c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    c.header(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://unpkg.com; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://unpkg.com https://fonts.googleapis.com; img-src 'self' data: blob: https://tiles.openfreemap.org https://server.arcgisonline.com https://tile.openstreetmap.org; connect-src 'self' https://tiles.openfreemap.org; worker-src 'self' blob:; font-src 'self' https://fonts.gstatic.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    );
    if (c.req.url.startsWith("https://")) {
      c.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
  });

  // Static design-system CSS, shared interactive map engine & lightweight SVG favicon
  app.get("/assets/styles.css", (c) => {
    c.header("Content-Type", "text/css; charset=utf-8");
    c.header("Cache-Control", "public, max-age=86400, s-maxage=86400");
    return c.body(DESIGN_SYSTEM_CSS);
  });

  app.get("/assets/map.js", (c) => {
    c.header("Content-Type", "application/javascript; charset=utf-8");
    c.header("Cache-Control", "public, max-age=86400, s-maxage=86400");
    return c.body(MAP_CLIENT_JS);
  });

  app.get("/favicon.ico", (c) => {
    c.header("Content-Type", "image/svg+xml; charset=utf-8");
    c.header("Cache-Control", "public, max-age=604800, s-maxage=604800");
    return c.body(CA_FAVICON_SVG);
  });

  // Health endpoint
  app.get("/health", (c) =>
    c.json({
      status: "ok",
      service: "california-rcfe-web",
      version: "0.6.0",
      endpoints: {
        web: "/",
        map: "/map",
        compare: "/compare",
        insights: "/insights",
        cities: "/cities",
        counties: "/counties",
        guides: "/guides",
        privacy: "/privacy",
        terms: "/terms",
        support: "/support",
        sources: "/sources",
        sources_api: "/api/v1/sources",
        changes: "/changes",
        changes_api: "/api/v1/changes",
        mcp: "/mcp",
        mcp_server_card: "/.well-known/mcp/server-card.json",
        agent_card: "/.well-known/agent-card.json",
        api_catalog: "/.well-known/api-catalog",
        api: "/api/v1/facilities",
        map_points_api: "/api/v1/map-points",
        openapi: "/openapi.json",
        llms: "/llms.txt",
        sitemap: "/sitemap.xml",
      },
      analytics_enabled: analytics.enabled,
    }),
  );

  // MCP Auto-Discovery Server Card (SEP-2127)
  const serveServerCard = (c: Context) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Access-Control-Allow-Origin", "*");
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.json(buildMcpServerCard(baseUrl));
  };
  app.get("/.well-known/mcp/server-card.json", serveServerCard);
  app.get("/.well-known/mcp.json", serveServerCard);

  // A2A Protocol Agent Card (/.well-known/agent-card.json)
  const serveAgentCard = (c: Context) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Access-Control-Allow-Origin", "*");
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.json(buildAgentCard(baseUrl));
  };
  app.get("/.well-known/agent-card.json", serveAgentCard);
  app.get("/.well-known/agent.json", serveAgentCard);

  // OpenAI ChatGPT Plugin / Apps Directory domain-ownership verification
  if (options.openaiAppsChallenge?.trim()) {
    const challengeToken = options.openaiAppsChallenge.trim();
    app.get("/.well-known/openai-apps-challenge", (c) => {
      c.header("Content-Type", "text/plain; charset=utf-8");
      c.header("Cache-Control", "public, max-age=300, s-maxage=3600");
      return c.body(challengeToken);
    });
  }

  // Required directory policy & support pages (/privacy, /terms, /support)
  app.get("/privacy", (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.html(
      <Layout
        title="Privacy Policy — California RCFE Catalog"
        description="Privacy policy for California RCFE Catalog: zero family accounts, zero ad tracking, zero lead brokerage, and public California CDSS & DHCS data provenance."
        canonicalUrl={`${baseUrl}/privacy`}
      >
        <PrivacyPage />
      </Layout>,
    );
  });

  app.get("/terms", (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.html(
      <Layout
        title="Terms of Use — California RCFE Catalog"
        description="Terms of use and independent public-utility disclosures for California RCFE Catalog, REST API, and Remote MCP Server."
        canonicalUrl={`${baseUrl}/terms`}
      >
        <TermsPage />
      </Layout>,
    );
  });

  app.get("/support", (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.html(
      <Layout
        title="Support & Data Verification — California RCFE Catalog"
        description="Contact California RCFE Catalog for data corrections, operator listing claims, official CDSS verification help, and ChatGPT/Claude MCP integration details."
        canonicalUrl={`${baseUrl}/support`}
      >
        <SupportPage baseUrl={baseUrl} />
      </Layout>,
    );
  });

  // Live Data Sources, Provenance Audit Ledger & Methodology (/sources, /sources.md, /api/v1/sources)
  const loadDataSourcesLedger = async () => {
    if (repo.getDataSourcesLedger) {
      return repo.getDataSourcesLedger();
    }
    const summary = await repo.getCountyCatalogSummary();
    return {
      generatedAt: new Date().toISOString(),
      coverage: {
        totalFacilities: summary.totals.totalFacilities,
        licensedFacilities: summary.totals.licensed,
        clinicalVerifiedFacilities: 0,
        alwLicensedFacilities: summary.totals.alwLicensed,
        geocodedFacilities: summary.totals.geocoded,
        acuteHospitals: 0,
        countiesDemographics: 0,
      },
      feeds: [
        {
          jobType: "cdss_csv" as const,
          agency: "California Department of Social Services (CDSS CCLD)",
          datasetName: "RCFE Facility Roster, Licensing Status, Visits, Citations & Complaints CSV",
          officialPortalUrl: "https://www.ccld.dss.ca.gov/carefacilitysearch/",
          cadence: "Daily automated sync (GitHub Actions)",
          scopeNote: "Official California CDSS RCFE licensing and compliance dataset.",
          lastSucceededAt: summary.lastSuccessfulSyncAt,
          sourceFilename: null,
          sourceSha256: null,
          recordsRead: summary.totals.totalFacilities,
        },
      ],
    };
  };

  app.get("/api/v1/sources", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const ledger = await loadDataSourcesLedger();
    c.header("Access-Control-Allow-Origin", "*");
    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    return c.json({
      independent_directory_notice:
        "California RCFE Catalog is an independent public-data directory synced from official California and U.S. government sources. It is not affiliated with or endorsed by the State of California.",
      deterministic_guarantee:
        "All licensing statuses, Title 22 citation notes, clinical clearances, hospital distances, and county demographics are parsed deterministically from official government records — never LLM-generated.",
      methodology_url: `${baseUrl}/sources`,
      markdown_url: `${baseUrl}/sources.md`,
      open_source_repo: "https://github.com/sohalp/AgentRCFECatalog",
      generated_at: ledger.generatedAt,
      coverage: {
        total_facilities: ledger.coverage.totalFacilities,
        licensed_facilities: ledger.coverage.licensedFacilities,
        clinical_verified_facilities: ledger.coverage.clinicalVerifiedFacilities,
        alw_licensed_facilities: ledger.coverage.alwLicensedFacilities,
        geocoded_facilities: ledger.coverage.geocodedFacilities,
        acute_hospitals: ledger.coverage.acuteHospitals,
        counties_demographics: ledger.coverage.countiesDemographics,
      },
      feeds: ledger.feeds.map((f) => ({
        job_type: f.jobType,
        agency: f.agency,
        dataset_name: f.datasetName,
        official_portal_url: f.officialPortalUrl,
        cadence: f.cadence,
        scope_note: f.scopeNote,
        last_succeeded_at: f.lastSucceededAt,
        source_filename: f.sourceFilename,
        source_sha256: f.sourceSha256,
        records_read: f.recordsRead,
      })),
    });
  });

  const serveSources = async (c: Context, explicitMarkdown: boolean) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const wantsMarkdown = explicitMarkdown || prefersMarkdown(c.req.header("accept"));
    const [ledger, summary] = await Promise.all([
      loadDataSourcesLedger(),
      wantsMarkdown ? Promise.resolve(null) : repo.getCountyCatalogSummary(),
    ]);

    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    c.header("Vary", "Accept");
    c.header("Link", `<${baseUrl}/sources.md>; rel="alternate"; type="text/markdown"`);

    if (wantsMarkdown) {
      c.header("Content-Type", "text/markdown; charset=utf-8");
      return c.body(renderSourcesMarkdown(ledger, baseUrl));
    }

    return c.html(
      <Layout
        title="Data Sources, Provenance & Methodology — California RCFE Catalog"
        description="Live audit ledger of official California CDSS, DHCS Medi-Cal ALW, CA HCAI hospital, and U.S. Census datasets powering California RCFE Catalog, with SHA-256 checksums, deterministic methodology, and discrepancy verification."
        canonicalUrl={`${baseUrl}/sources`}
        markdownAlternateUrl={`${baseUrl}/sources.md`}
        jsonLdBlocks={summary ? [buildDatasetJsonLd(baseUrl, summary)] : undefined}
        lastSyncedDate={summary?.lastSuccessfulSyncAt ? summary.lastSuccessfulSyncAt.slice(0, 10) : undefined}
      >
        <SourcesPage ledger={ledger} baseUrl={baseUrl} />
      </Layout>,
    );
  };
  app.get("/sources", (c) => serveSources(c, false));
  app.get("/sources.md", (c) => serveSources(c, true));

  // Live Regulatory & Enforcement Activity Feed (/changes, /changes.md, /api/v1/changes)
  const VALID_CHANGE_EVENTS = new Set([
    "all",
    "type_a_increase",
    "status_changed",
    "citations_changed",
    "administrator_changed",
    "capacity_changed",
    "alw_changed",
    "facility_added",
    "clinical_clearance_changed",
  ]);

  const parseChangeFeedParams = (c: Context) => {
    const rawCounty = (c.req.query("county") ?? "").trim();
    const rawEvent = (c.req.query("event") ?? "all").trim().toLowerCase();
    const eventFilter = (VALID_CHANGE_EVENTS.has(rawEvent) ? rawEvent : "all") as
      | "all"
      | "type_a_increase"
      | "status_changed"
      | "citations_changed"
      | "administrator_changed"
      | "capacity_changed"
      | "alw_changed"
      | "facility_added"
      | "clinical_clearance_changed";
    const daysNum = Number.parseInt(c.req.query("days") ?? "30", 10);
    const days = Number.isFinite(daysNum) ? Math.min(Math.max(daysNum, 1), 90) : 30;
    const limitNum = Number.parseInt(c.req.query("limit") ?? "60", 10);
    const limit = Number.isFinite(limitNum) ? Math.min(Math.max(limitNum, 1), 200) : 60;
    return {
      county: rawCounty.length > 0 ? rawCounty : undefined,
      eventFilter,
      days,
      limit,
    };
  };

  const loadRecentChanges = async (params: ReturnType<typeof parseChangeFeedParams>) => {
    if (repo.getRecentFacilityChanges) {
      return repo.getRecentFacilityChanges(params);
    }
    return {
      days: params.days,
      county: params.county ? params.county.toUpperCase() : null,
      eventFilter: params.eventFilter,
      totals: {
        totalEvents: 0,
        statusChanged: 0,
        citationsChanged: 0,
        typeAIncreases: 0,
        administratorChanged: 0,
        capacityChanged: 0,
        alwChanged: 0,
        facilityAdded: 0,
        clinicalClearanceChanged: 0,
      },
      events: [],
    };
  };

  app.get("/api/v1/changes", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const params = parseChangeFeedParams(c);
    const feed = await loadRecentChanges(params);
    c.header("Access-Control-Allow-Origin", "*");
    c.header("Cache-Control", "public, max-age=300, s-maxage=14400, stale-while-revalidate=86400");
    return c.json({
      source: "California CDSS CCLD & DHCS Medi-Cal ALW Daily Diff",
      methodology_url: `${baseUrl}/sources`,
      days: feed.days,
      county: feed.county,
      event_filter: feed.eventFilter,
      totals: {
        total_events: feed.totals.totalEvents,
        type_a_increases: feed.totals.typeAIncreases,
        status_changed: feed.totals.statusChanged,
        citations_changed: feed.totals.citationsChanged,
        administrator_changed: feed.totals.administratorChanged,
        capacity_changed: feed.totals.capacityChanged,
        alw_changed: feed.totals.alwChanged,
        facility_added: feed.totals.facilityAdded,
        clinical_clearance_changed: feed.totals.clinicalClearanceChanged,
      },
      events: feed.events.map((ev) => ({
        id: ev.id,
        cdss_facility_number: ev.cdssFacilityNumber,
        facility_name: ev.facilityName,
        city: ev.city,
        county: ev.county,
        license_status: ev.licenseStatus,
        capacity: ev.capacity,
        event_type: ev.eventType,
        field_name: ev.fieldName,
        old_value: ev.oldValue,
        new_value: ev.newValue,
        type_a_delta: ev.typeADelta,
        type_b_delta: ev.typeBDelta,
        detected_at: ev.detectedAt,
        facility_url: `${baseUrl}/facility/${ev.cdssFacilityNumber}`,
      })),
    });
  });

  const serveChanges = async (c: Context, explicitMarkdown: boolean) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const wantsMarkdown = explicitMarkdown || prefersMarkdown(c.req.header("accept"));
    const params = parseChangeFeedParams(c);
    const [feed, counties, summary] = await Promise.all([
      loadRecentChanges(params),
      wantsMarkdown ? Promise.resolve([]) : repo.listTopCounties(58),
      wantsMarkdown ? Promise.resolve(null) : repo.getCountyCatalogSummary(),
    ]);

    c.header("Cache-Control", "public, max-age=300, s-maxage=14400, stale-while-revalidate=86400");
    c.header("Vary", "Accept");
    c.header("Link", `<${baseUrl}/changes.md>; rel="alternate"; type="text/markdown"`);

    if (wantsMarkdown) {
      c.header("Content-Type", "text/markdown; charset=utf-8");
      return c.body(renderChangesMarkdown(feed, baseUrl));
    }

    return c.html(
      <Layout
        title="California RCFE Licensing & Enforcement Activity Feed — California RCFE Catalog"
        description="Daily automated diff of California CDSS RCFE licensing changes: new Type A safety citations, Probation orders, closures, administrator turnover, and Medi-Cal ALW updates."
        canonicalUrl={`${baseUrl}/changes`}
        markdownAlternateUrl={`${baseUrl}/changes.md`}
        lastSyncedDate={summary?.lastSuccessfulSyncAt ? summary.lastSuccessfulSyncAt.slice(0, 10) : undefined}
      >
        <ChangesPage feed={feed} counties={counties} />
      </Layout>,
    );
  };
  app.get("/changes", (c) => serveChanges(c, false));
  app.get("/changes.md", (c) => serveChanges(c, true));

  // RFC 9727 API Catalog (/.well-known/api-catalog)
  app.get("/.well-known/api-catalog", (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Content-Type", 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"');
    c.header("Access-Control-Allow-Origin", "*");
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.body(JSON.stringify(buildApiCatalog(baseUrl), null, 2));
  });

  // Official MCP Registry HTTP domain-ownership verification (/.well-known/mcp-registry-auth)
  if (options.mcpRegistryAuth?.trim()) {
    const authValue = options.mcpRegistryAuth.trim();
    app.get("/.well-known/mcp-registry-auth", (c) => {
      c.header("Content-Type", "text/plain; charset=utf-8");
      c.header("Cache-Control", "public, max-age=300, s-maxage=3600");
      return c.body(authValue);
    });
  }

  // IndexNow instant-indexing key verification file (/<INDEXNOW_KEY>.txt)
  if (options.indexNowKey?.trim()) {
    const cleanIndexNowKey = options.indexNowKey.trim();
    if (/^[a-zA-Z0-9-]{8,128}$/.test(cleanIndexNowKey)) {
      app.get(`/${cleanIndexNowKey}.txt`, (c) => {
        c.header("Content-Type", "text/plain; charset=utf-8");
        c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
        return c.body(cleanIndexNowKey);
      });
    }
  }

  // Crawlability: robots.txt & paginated XML sitemaps
  app.get("/robots.txt", (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Content-Type", "text/plain; charset=utf-8");
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.body(renderRobotsTxt(baseUrl));
  });

  app.get("/sitemap.xml", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const total = await repo.countAllFacilities();
    const pageCount = Math.max(1, Math.ceil(total / SITEMAP_PAGE_SIZE));
    c.header("Content-Type", "application/xml; charset=utf-8");
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.body(renderSitemapIndex(baseUrl, pageCount));
  });

  app.get("/sitemaps/core.xml", (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Content-Type", "application/xml; charset=utf-8");
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.body(renderCoreSitemap(baseUrl));
  });

  app.get("/sitemaps/counties.xml", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const counties = await repo.listTopCounties(58);
    c.header("Content-Type", "application/xml; charset=utf-8");
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.body(renderCountiesSitemap(baseUrl, counties));
  });

  app.get("/sitemaps/cities.xml", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const cities = await repo.listActiveCities(1000);
    c.header("Content-Type", "application/xml; charset=utf-8");
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.body(renderCitiesSitemap(baseUrl, cities));
  });

  app.get("/sitemaps/facilities/:pageParam", async (c) => {
    const raw = c.req.param("pageParam") ?? "";
    const match = raw.match(/^(\d+)\.xml$/);
    if (!match) {
      return c.text("Invalid sitemap page.", 404);
    }
    const pageNum = Number.parseInt(match[1]!, 10);
    if (!Number.isFinite(pageNum) || pageNum < 1) {
      return c.text("Invalid sitemap page.", 404);
    }

    const rows = await repo.listFacilitySitemapPage(pageNum - 1, SITEMAP_PAGE_SIZE);
    if (rows.length === 0) {
      return c.text("Sitemap page not found.", 404);
    }

    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Content-Type", "application/xml; charset=utf-8");
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.body(renderFacilitiesSitemap(baseUrl, rows));
  });

  // Unified Remote MCP Server (Streamable HTTP — works on both Cloudflare Workers & Node.js)
  app.options("/mcp", (c) => {
    c.header("Access-Control-Allow-Origin", "*");
    c.header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    c.header("Access-Control-Allow-Headers", "Content-Type, Accept, Mcp-Session-Id");
    return c.body(null, 204);
  });

  app.post("/mcp", async (c) => {
    const startedMs = performance.now();
    const meta = extractRequestMeta(c.req.raw.headers);
    const waitUntil = getSafeWaitUntil(c);

    const MAX_MCP_BODY_BYTES = 65536;
    const contentLengthHeader = c.req.header("content-length");
    if (contentLengthHeader) {
      const declaredLen = Number.parseInt(contentLengthHeader, 10);
      if (Number.isFinite(declaredLen) && declaredLen > MAX_MCP_BODY_BYTES) {
        return c.json(
          {
            jsonrpc: "2.0",
            error: { code: -32600, message: "Payload too large (max 64 KiB)." },
            id: null,
          },
          413,
        );
      }
    }

    let parsedBody: unknown;
    try {
      const rawText = await c.req.text();
      if (rawText.length > MAX_MCP_BODY_BYTES) {
        return c.json(
          {
            jsonrpc: "2.0",
            error: { code: -32600, message: "Payload too large (max 64 KiB)." },
            id: null,
          },
          413,
        );
      }
      parsedBody = JSON.parse(rawText);
    } catch {
      return c.json(
        {
          jsonrpc: "2.0",
          error: { code: -32700, message: "Parse error: invalid JSON body" },
          id: null,
        },
        400,
      );
    }

    const parsedRpc =
      parsedBody && typeof parsedBody === "object" && !Array.isArray(parsedBody)
        ? (parsedBody as { method?: string; params?: Record<string, unknown> })
        : null;
    const rpcToolArgs =
      parsedRpc?.method === "tools/call"
        ? ((parsedRpc.params?.["arguments"] ?? {}) as Record<string, unknown>)
        : {};
    let telemetryCapturedByHook = false;

    const server = createRcfeMcpServer(repo, {
      publicBaseUrl: resolveBaseUrl(c.req.url, options.baseUrl),
      accessTier: "free_preview",
      onToolCompleted: (completed) => {
        telemetryCapturedByHook = true;
        analytics.capture(
          "mcp_tool_called",
          {
            transport: "streamable-http",
            tool_name: completed.toolName,
            tool_category: completed.toolCategory,
            access_tier: completed.accessTier,
            total_matching: completed.totalMatching,
            returned_count: completed.returnedCount,
            truncated_by_preview: completed.truncatedByPreview,
            unreturned_rows_count: completed.unreturnedRowsCount,
            b2b_intent_filter: completed.b2bIntentFilter,
            is_error: completed.isError,
            county: rpcToolArgs["county"] ?? null,
            city: rpcToolArgs["city"] ?? null,
            zip: rpcToolArgs["zip"] ?? null,
            radius_miles: rpcToolArgs["radius_miles"] ?? null,
            max_capacity: rpcToolArgs["max_capacity"] ?? null,
            alw_only: rpcToolArgs["alw_only"] ?? null,
            zero_type_a: rpcToolArgs["zero_type_a"] ?? null,
            event_filter: rpcToolArgs["event_filter"] ?? null,
            transition_focus: rpcToolArgs["transition_focus"] ?? null,
            rank_by: rpcToolArgs["rank_by"] ?? null,
            days: rpcToolArgs["days"] ?? null,
            cdss_facility_number: rpcToolArgs["cdss_facility_number"] ?? null,
            cdss_facility_numbers: rpcToolArgs["cdss_facility_numbers"] ?? null,
            status_code: 200,
            duration_ms: completed.durationMs,
          },
          meta,
          waitUntil,
        );
      },
    });
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    await server.connect(transport);
    const response = await transport.handleRequest(c.req.raw, { parsedBody });

    // Record initialize & non-handler MCP calls asynchronously via waitUntil (never delays response)
    if (parsedRpc) {
      const durationMs = Math.round(performance.now() - startedMs);

      if (parsedRpc.method === "initialize") {
        const clientInfo = parsedRpc.params?.["clientInfo"] as
          | { name?: string; version?: string }
          | undefined;
        analytics.capture(
          "mcp_initialize",
          {
            transport: "streamable-http",
            client_name: clientInfo?.name ?? null,
            client_version: clientInfo?.version ?? null,
            duration_ms: durationMs,
          },
          meta,
          waitUntil,
        );
      } else if (parsedRpc.method === "tools/call" && !telemetryCapturedByHook) {
        const toolName =
          typeof parsedRpc.params?.["name"] === "string" ? parsedRpc.params["name"] : "unknown";
        const knownTools = new Set([
          "search_rcfes",
          "get_facility_profile",
          "compare_rcfes",
          "get_california_rcfe_stats",
          "query_regulatory_changes",
          "analyze_operator_portfolio",
          "analyze_county_market",
        ]);
        // Only emit fallback when the tool name is unknown or HTTP failed before the tool handler ran
        if (!knownTools.has(toolName) || response.status >= 400) {
          analytics.capture(
            "mcp_tool_called",
            {
              transport: "streamable-http",
              tool_name: toolName,
              tool_category: "consumer",
              access_tier: "public",
              total_matching: null,
              returned_count: null,
              truncated_by_preview: false,
              unreturned_rows_count: 0,
              b2b_intent_filter: null,
              is_error: true,
              county: rpcToolArgs["county"] ?? null,
              city: rpcToolArgs["city"] ?? null,
              zip: rpcToolArgs["zip"] ?? null,
              radius_miles: rpcToolArgs["radius_miles"] ?? null,
              max_capacity: rpcToolArgs["max_capacity"] ?? null,
              alw_only: rpcToolArgs["alw_only"] ?? null,
              zero_type_a: rpcToolArgs["zero_type_a"] ?? null,
              cdss_facility_number: rpcToolArgs["cdss_facility_number"] ?? null,
              cdss_facility_numbers: rpcToolArgs["cdss_facility_numbers"] ?? null,
              status_code: response.status,
              duration_ms: durationMs,
            },
            meta,
            waitUntil,
          );
        }
      }
    }

    // Clone headers to add CORS for browser-based MCP clients (Inspector, remote connectors)
    const headers = new Headers(response.headers);
    headers.set("Access-Control-Allow-Origin", "*");
    headers.set("Access-Control-Expose-Headers", "Mcp-Session-Id");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  });

  app.on(["GET", "DELETE"], "/mcp", (c) =>
    c.json(
      {
        jsonrpc: "2.0",
        error: {
          code: -32000,
          message: "Method not allowed: stateless Streamable HTTP MCP accepts POST /mcp.",
        },
        id: null,
      },
      405,
    ),
  );

  // Agent readability indexes: /llms.txt and /llms-full.txt
  app.get("/llms.txt", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const summary = await repo.getCountyCatalogSummary();
    c.header("Content-Type", "text/plain; charset=utf-8");
    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    return c.body(renderLlmsTxt(baseUrl, summary));
  });

  app.get("/llms-full.txt", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const summary = await repo.getCountyCatalogSummary();
    c.header("Content-Type", "text/plain; charset=utf-8");
    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    return c.body(renderLlmsFullTxt(baseUrl, summary));
  });

  // OpenAPI 3.1 Specification
  app.get("/openapi.json", (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    return c.json(buildOpenApiSpec(baseUrl));
  });

  // REST API v1: Search facilities
  app.get("/api/v1/facilities", async (c) => {
    const parsed = SearchQueryParamsSchema.safeParse(c.req.query());
    if (!parsed.success) {
      return c.json(
        {
          error: "INVALID_QUERY_PARAMETERS",
          issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        },
        400,
      );
    }

    const page = await repo.searchFacilitiesPage(toFacilitySearchFilter(parsed.data));

    analytics.capture(
      "directory_searched",
      {
        channel: "api",
        county: parsed.data.county ?? null,
        city: parsed.data.city ?? null,
        zip: parsed.data.zip ?? null,
        radius_miles: parsed.data.radius_miles ?? null,
        max_capacity: parsed.data.max_capacity ?? null,
        alw_only: parsed.data.alw_only ?? null,
        zero_type_a: parsed.data.zero_type_a ?? null,
        result_count: page.totalMatching,
      },
      extractRequestMeta(c.req.raw.headers),
      getSafeWaitUntil(c),
    );

    c.header("Cache-Control", "public, max-age=60, s-maxage=14400, stale-while-revalidate=86400");
    return c.json({
      total_matching: page.totalMatching,
      returned: page.hits.length,
      limit: page.limit,
      offset: page.offset,
      search_center: page.searchCenter,
      results: page.hits.map((h) => ({
        distance_miles: h.distanceMiles,
        facility: h.facility,
      })),
    });
  });

  // REST API v1: Single facility detailed dossier
  app.get("/api/v1/facilities/:id", async (c) => {
    const rawId = c.req.param("id");
    if (!/\d/.test(rawId)) {
      return c.json({ error: "INVALID_FACILITY_NUMBER" }, 400);
    }
    const normalizedId = normalizeFacilityNumber(rawId);
    const profile = await repo.getDetailedFacilityProfile(normalizedId);
    if (!profile) {
      return c.json(
        {
          error: "FACILITY_NOT_FOUND",
          cdss_facility_number: normalizedId,
        },
        404,
      );
    }

    analytics.capture(
      "facility_viewed",
      {
        channel: "api",
        cdss_facility_number: profile.facility.cdss_facility_number,
        county: profile.facility.location.county,
        city: profile.facility.location.city,
        license_status: profile.facility.license_status,
        accepts_alw_medi_cal: profile.facility.accepts_alw_medi_cal,
      },
      extractRequestMeta(c.req.raw.headers),
      getSafeWaitUntil(c),
    );

    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    return c.json({
      status_warning: profile.statusWarning,
      facility: profile.facility,
      compliance_signals: profile.complianceSignals ?? null,
      repeat_citations: profile.repeatCitations ?? [],
      operator_portfolio: profile.operatorPortfolio ?? null,
      nearest_hospitals: profile.nearestHospitals ?? [],
      recent_inspections: profile.recentInspections,
      recent_complaints: profile.recentComplaints,
    });
  });

  // REST API v1: Compact edge-cached map points for interactive /map explorer
  app.get("/api/v1/map-points", async (c) => {
    const scopeParam = (c.req.query("scope") ?? "active").trim().toLowerCase();
    const scope = scopeParam === "all" ? "all" : "active";
    const county = c.req.query("county")?.trim().slice(0, 80) || undefined;
    const city = c.req.query("city")?.trim().slice(0, 120) || undefined;

    const points = repo.listGeocodedMapPoints
      ? await repo.listGeocodedMapPoints({ scope, county, city })
      : [];

    const encodeType = (t: string): number =>
      t === "RCFE_SMALL_BOARD_AND_CARE"
        ? 0
        : t === "RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY"
          ? 2
          : 1;
    const encodeStatus = (s: string): number =>
      s === "Licensed" ? 0 : s === "Probation" ? 1 : s === "Pending" ? 2 : 3;

    const rows = points.map((p) => [
      p.id,
      p.name,
      p.lat,
      p.lng,
      p.capacity,
      encodeType(p.facilityType),
      encodeStatus(p.licenseStatus),
      p.alw ? 1 : 0,
      p.typeA,
      p.typeB,
      p.city ?? "",
      p.county ?? "",
      p.address ?? "",
      p.zip ?? "",
      p.phone ?? "",
    ]);

    c.header("Cache-Control", "public, max-age=300, s-maxage=43200, stale-while-revalidate=86400");
    return c.json({
      version: 1,
      scope,
      count: rows.length,
      fields: [
        "id",
        "name",
        "lat",
        "lng",
        "capacity",
        "facilityType",
        "status",
        "alw",
        "typeA",
        "typeB",
        "city",
        "county",
        "address",
        "zip",
        "phone",
      ],
      rows,
    });
  });

  // REST API v1: Statewide or county stats
  app.get("/api/v1/stats", async (c) => {
    const county = c.req.query("county");
    const summary = await repo.getCountyCatalogSummary(county);
    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    return c.json({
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
    });
  });

  // Facility Markdown mirror (/facility/:id.md) AND Canonical SSR HTML (/facility/:id)
  // Also supports HTTP content negotiation: `Accept: text/markdown` serves the compact Markdown dossier directly.
  app.get("/facility/:idParam", async (c) => {
    const rawParam = c.req.param("idParam");
    const isExplicitMarkdown = rawParam.endsWith(".md");
    const wantsMarkdown = isExplicitMarkdown || prefersMarkdown(c.req.header("accept"));
    const stripped = isExplicitMarkdown ? rawParam.slice(0, -3) : rawParam;
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);

    if (!/^\d{7,10}$/.test(stripped)) {
      if (wantsMarkdown) {
        return c.text("Invalid CDSS facility number.", 400);
      }
      return c.html(
        <Layout
          title="Invalid Facility Number — California RCFE Catalog"
          description="Invalid CDSS facility number."
          canonicalUrl={`${baseUrl}/`}
        >
          <h1>Invalid Facility Number</h1>
          <p>
            CDSS facility numbers must be 9 digits (for example, <a href="/facility/312700311">312700311</a>).
          </p>
        </Layout>,
        400,
      );
    }

    const normalizedId = normalizeFacilityNumber(stripped);
    const [profile, peerTable] = await Promise.all([
      repo.getDetailedFacilityProfile(normalizedId),
      wantsMarkdown ? Promise.resolve(null) : repo.getPeerBenchmarkTable(),
    ]);

    if (!profile) {
      if (wantsMarkdown) {
        return c.text(`Facility ${normalizedId} not found.`, 404);
      }
      return c.html(
        <Layout
          title={`Facility ${normalizedId} Not Found — California RCFE Catalog`}
          description={`No California RCFE found with CDSS Facility Number ${normalizedId}.`}
          canonicalUrl={`${baseUrl}/facility/${normalizedId}`}
        >
          <h1>Facility Not Found</h1>
          <p>
            No California RCFE record was found for CDSS Facility Number <code class="mono">{normalizedId}</code>.{" "}
            <a href="/">Return to the search directory.</a>
          </p>
        </Layout>,
        404,
      );
    }

    const f = profile.facility;
    analytics.capture(
      "facility_viewed",
      {
        channel: wantsMarkdown ? "markdown" : "html",
        content_negotiated: !isExplicitMarkdown && wantsMarkdown,
        cdss_facility_number: f.cdss_facility_number,
        county: f.location.county,
        city: f.location.city,
        license_status: f.license_status,
        accepts_alw_medi_cal: f.accepts_alw_medi_cal,
      },
      extractRequestMeta(c.req.raw.headers),
      getSafeWaitUntil(c),
    );

    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    c.header("Vary", "Accept");
    c.header("Link", `<${baseUrl}/facility/${f.cdss_facility_number}.md>; rel="alternate"; type="text/markdown"`);

    if (wantsMarkdown) {
      c.header("Content-Type", "text/markdown; charset=utf-8");
      return c.body(renderFacilityMarkdown(profile, baseUrl));
    }

    const jsonLdBlocks = buildFacilityJsonLd(profile, baseUrl);
    const webMcpContracts = buildFacilityWebMcpContracts(baseUrl, f.cdss_facility_number);
    const benchmark = peerTable
      ? resolveFacilityPeerBenchmark(peerTable, f.location.county, f.capacity, f.facility_type)
      : undefined;
    const nearbyPeers =
      f.location.lat !== null && f.location.lng !== null && repo.listNearbyGeocodedPeers
        ? await repo.listNearbyGeocodedPeers(f.cdss_facility_number, f.location.lat, f.location.lng, 5, 12)
        : [];

    return c.html(
      <Layout
        title={`${f.name} (CDSS #${f.cdss_facility_number}) — California RCFE Catalog`}
        description={`${f.name} in ${f.location.city ?? f.location.county ?? "California"} — License Status: ${f.license_status}, Capacity: ${f.capacity ?? "unspecified"} beds, Type A Citations: ${f.compliance_summary_reported.type_a_citations}.`}
        canonicalUrl={`${baseUrl}/facility/${f.cdss_facility_number}`}
        markdownAlternateUrl={`${baseUrl}/facility/${f.cdss_facility_number}.md`}
        jsonLdBlocks={jsonLdBlocks}
        webMcpContracts={webMcpContracts}
      >
        <FacilityPage profile={profile} benchmark={benchmark} nearbyPeers={nearbyPeers} />
      </Layout>,
    );
  });

  // B2B Pro Intelligence Early Access Funnel (GET & POST /pro-access — noindex, no-store, $0 Neon capture)
  app.get("/pro-access", (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Cache-Control", "no-store");
    c.header("X-Robots-Tag", "noindex, nofollow");

    const rawSource = (c.req.query("source") ?? "direct").trim().toLowerCase();
    const source = /^[a-z0-9_-]{1,32}$/.test(rawSource) ? rawSource : "direct";
    const rawTool = (c.req.query("tool") ?? "").trim().toLowerCase();
    const sourceTool = /^[a-z0-9_-]{1,64}$/.test(rawTool) ? rawTool : "";

    const meta = extractRequestMeta(c.req.raw.headers);
    analytics.capture(
      "pro_access_page_viewed",
      {
        channel: "html",
        source,
        source_tool: sourceTool || null,
      },
      meta,
      getSafeWaitUntil(c),
    );

    return c.html(
      <Layout
        title="B2B Pro Intelligence Early Access — California RCFE Catalog"
        description="Request B2B Pro workspace access for 90-day California CDSS regulatory change feeds, multi-home operator audits, and 58-county market analytics."
        canonicalUrl={`${baseUrl}/pro-access`}
        robotsMeta="noindex, nofollow"
      >
        <ProAccessPage values={{ source, source_tool: sourceTool }} />
      </Layout>,
    );
  });

  app.post("/pro-access", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    c.header("Cache-Control", "no-store");
    c.header("X-Robots-Tag", "noindex, nofollow");

    const MAX_PRO_BODY_BYTES = 8192;
    const contentLengthHeader = c.req.header("content-length");
    if (contentLengthHeader) {
      const declaredLen = Number.parseInt(contentLengthHeader, 10);
      if (Number.isFinite(declaredLen) && declaredLen > MAX_PRO_BODY_BYTES) {
        return c.text("Request payload too large (max 8 KiB).", 413);
      }
    }

    const rawText = await c.req.text();
    if (rawText.length > MAX_PRO_BODY_BYTES) {
      return c.text("Request payload too large (max 8 KiB).", 413);
    }

    const form = new URLSearchParams(rawText);
    const honeypot = (form.get("website_url") ?? "").trim();
    if (honeypot.length > 0) {
      return c.html(
        <Layout
          title="Pro Access Request Received — California RCFE Catalog"
          description="B2B Pro Intelligence early access request received."
          canonicalUrl={`${baseUrl}/pro-access`}
          robotsMeta="noindex, nofollow"
        >
          <ProAccessPage submitted={{ status: "honeypot" }} />
        </Layout>,
      );
    }

    const rawValues: Partial<ProAccessFormValues> = {
      contact_name: form.get("contact_name") ?? "",
      email: form.get("email") ?? "",
      organization: form.get("organization") ?? "",
      role: (form.get("role") ?? "vendor") as ProAccessRole,
      preferred_channel: (form.get("preferred_channel") ?? "mcp") as ProAccessChannel,
      wtp_band: (form.get("wtp_band") ?? "49_149") as ProAccessWtpBand,
      source: form.get("source") ?? "direct",
      source_tool: form.get("source_tool") ?? "",
      use_case_notes: form.get("use_case_notes") ?? "",
    };

    const parsed = ProAccessSubmissionSchema.safeParse({
      contact_name: rawValues.contact_name,
      email: rawValues.email,
      organization: rawValues.organization,
      role: form.get("role") ?? "",
      preferred_channel: form.get("preferred_channel") ?? "",
      wtp_band: form.get("wtp_band") ?? "",
      source: rawValues.source,
      source_tool: rawValues.source_tool,
      use_case_notes: rawValues.use_case_notes,
    });

    if (!parsed.success) {
      const errorMessage = parsed.error.issues.map((i) => i.message).join(" ");
      return c.html(
        <Layout
          title="B2B Pro Intelligence Early Access — California RCFE Catalog"
          description="Pro access request validation error."
          canonicalUrl={`${baseUrl}/pro-access`}
          robotsMeta="noindex, nofollow"
        >
          <ProAccessPage values={rawValues} errorMessage={errorMessage} />
        </Layout>,
        400,
      );
    }

    if (!repo.createProAccessRequest) {
      return c.html(
        <Layout
          title="B2B Pro Intelligence Early Access — California RCFE Catalog"
          description="Pro access request temporarily unavailable."
          canonicalUrl={`${baseUrl}/pro-access`}
          robotsMeta="noindex, nofollow"
        >
          <ProAccessPage
            values={rawValues}
            errorMessage="Pro access requests are temporarily unavailable. Please try again shortly."
          />
        </Layout>,
        503,
      );
    }

    const meta = extractRequestMeta(c.req.raw.headers);
    const submitterIpHash = await hashIpForClaimLimit(meta.ip);
    const result = await repo.createProAccessRequest({
      contactName: parsed.data.contact_name,
      email: parsed.data.email,
      organization: parsed.data.organization,
      role: parsed.data.role,
      preferredChannel: parsed.data.preferred_channel,
      wtpBand: parsed.data.wtp_band,
      source: parsed.data.source,
      sourceTool: parsed.data.source_tool,
      useCaseNotes: parsed.data.use_case_notes,
      submitterIpHash,
      userAgent: meta.userAgent,
    });

    if (result.status === "rate_limited") {
      return c.html(
        <Layout
          title="B2B Pro Intelligence Early Access — California RCFE Catalog"
          description="Too many Pro access requests."
          canonicalUrl={`${baseUrl}/pro-access`}
          robotsMeta="noindex, nofollow"
        >
          <ProAccessPage
            values={rawValues}
            errorMessage="Too many requests were submitted from this network in the last 24 hours. Please try again tomorrow."
          />
        </Layout>,
        429,
      );
    }

    const waitUntil = getSafeWaitUntil(c);
    if (result.status === "created") {
      // Strictly PII-free PostHog conversion event (no contact name, email, or organization)
      analytics.capture(
        "pro_access_requested",
        {
          channel: "html",
          role: parsed.data.role,
          preferred_channel: parsed.data.preferred_channel,
          wtp_band: parsed.data.wtp_band,
          source: parsed.data.source,
          source_tool: parsed.data.source_tool,
          has_notes: parsed.data.use_case_notes !== null,
        },
        meta,
        waitUntil,
      );

      if (options.sendClaimEmail) {
        const subject = `[RCFE Pro Access #${result.id}] ${parsed.data.role} · ${parsed.data.preferred_channel} (${parsed.data.wtp_band})`;
        const orgLabel = parsed.data.organization ?? "Not provided";
        const notesLabel = parsed.data.use_case_notes ?? "None";
        const sourceLabel = parsed.data.source_tool
          ? `${parsed.data.source} (tool: ${parsed.data.source_tool})`
          : parsed.data.source;

        const textLines = [
          `New B2B Pro Access Request #${result.id}`,
          ``,
          `Name: ${parsed.data.contact_name}`,
          `Email: ${parsed.data.email}`,
          `Organization: ${orgLabel}`,
          `Role: ${parsed.data.role}`,
          `Preferred Channel: ${parsed.data.preferred_channel}`,
          `Budget / Pricing Band: ${parsed.data.wtp_band}`,
          `Attribution Source: ${sourceLabel}`,
          `Use Case Notes: ${notesLabel}`,
        ].join("\n");

        const html = [
          `<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;max-width:600px;color:#1C1917;line-height:1.5;">`,
          `<h2 style="margin:0 0 8px;color:#046B99;">New B2B Pro Access Request #${result.id}</h2>`,
          `<table style="border-collapse:collapse;width:100%;font-size:14px;margin-bottom:14px;">`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Contact</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(parsed.data.contact_name)} &lt;${escapeEmailHtml(parsed.data.email)}&gt;</td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Organization</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(orgLabel)}</td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Role</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(parsed.data.role)}</td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Preferred Channel</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;"><strong>${escapeEmailHtml(parsed.data.preferred_channel)}</strong></td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Pricing Preference</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(parsed.data.wtp_band)}</td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Source</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(sourceLabel)}</td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Use Case Notes</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(notesLabel)}</td></tr>`,
          `</table>`,
          `</div>`,
        ].join("");

        const emailPromise = options
          .sendClaimEmail({
            subject,
            text: textLines,
            html,
            replyTo: parsed.data.email,
          })
          .catch(() => undefined);
        if (waitUntil) {
          waitUntil(emailPromise);
        } else {
          void emailPromise;
        }
      }
    }

    return c.html(
      <Layout
        title="Pro Access Request Received — California RCFE Catalog"
        description="Your B2B Pro Intelligence early access request has been received."
        canonicalUrl={`${baseUrl}/pro-access`}
        robotsMeta="noindex, nofollow"
      >
        <ProAccessPage submitted={{ status: result.status, referenceId: result.id }} />
      </Layout>,
    );
  });

  // Inbound Facility Owner Claim Form (GET & POST /facility/:id/claim — noindex, no-store, $0 native Neon capture)
  app.get("/facility/:id/claim", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const normalizedId = normalizeFacilityNumber(c.req.param("id"));
    c.header("Cache-Control", "no-store");
    c.header("X-Robots-Tag", "noindex, nofollow");

    const profile = await repo.getDetailedFacilityProfile(normalizedId);
    if (!profile) {
      return c.html(
        <Layout
          title={`Facility ${normalizedId} Not Found — California RCFE Catalog`}
          description={`No California RCFE found with CDSS Facility Number ${normalizedId}.`}
          canonicalUrl={`${baseUrl}/facility/${normalizedId}`}
          robotsMeta="noindex, nofollow"
        >
          <h1>Facility Not Found</h1>
          <p>
            No California RCFE record was found for CDSS Facility Number <code class="mono">{normalizedId}</code>.{" "}
            <a href="/">Return to the search directory.</a>
          </p>
        </Layout>,
        404,
      );
    }

    const f = profile.facility;
    return c.html(
      <Layout
        title={`Claim Listing: ${f.name} (CDSS #${f.cdss_facility_number}) — California RCFE Catalog`}
        description={`Claim the California RCFE Catalog profile for ${f.name} to share verified open beds and care details.`}
        canonicalUrl={`${baseUrl}/facility/${f.cdss_facility_number}`}
        robotsMeta="noindex, nofollow"
      >
        <ClaimPage profile={profile} />
      </Layout>,
    );
  });

  app.post("/facility/:id/claim", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const normalizedId = normalizeFacilityNumber(c.req.param("id"));
    c.header("Cache-Control", "no-store");
    c.header("X-Robots-Tag", "noindex, nofollow");

    const MAX_CLAIM_BODY_BYTES = 8192;
    const contentLengthHeader = c.req.header("content-length");
    if (contentLengthHeader) {
      const declaredLen = Number.parseInt(contentLengthHeader, 10);
      if (Number.isFinite(declaredLen) && declaredLen > MAX_CLAIM_BODY_BYTES) {
        return c.text("Claim payload too large (max 8 KiB).", 413);
      }
    }

    const rawText = await c.req.text();
    if (rawText.length > MAX_CLAIM_BODY_BYTES) {
      return c.text("Claim payload too large (max 8 KiB).", 413);
    }

    const profile = await repo.getDetailedFacilityProfile(normalizedId);
    if (!profile) {
      return c.html(
        <Layout
          title={`Facility ${normalizedId} Not Found — California RCFE Catalog`}
          description={`No California RCFE found with CDSS Facility Number ${normalizedId}.`}
          canonicalUrl={`${baseUrl}/facility/${normalizedId}`}
          robotsMeta="noindex, nofollow"
        >
          <h1>Facility Not Found</h1>
          <p>
            No California RCFE record was found for CDSS Facility Number <code class="mono">{normalizedId}</code>.{" "}
            <a href="/">Return to the search directory.</a>
          </p>
        </Layout>,
        404,
      );
    }

    const f = profile.facility;
    if (f.license_status === "Closed") {
      return c.html(
        <Layout
          title={`Claim Listing: ${f.name} — California RCFE Catalog`}
          description={`Closed facilities cannot publish open-bed listings.`}
          canonicalUrl={`${baseUrl}/facility/${f.cdss_facility_number}`}
          robotsMeta="noindex, nofollow"
        >
          <ClaimPage profile={profile} />
        </Layout>,
        400,
      );
    }

    const form = new URLSearchParams(rawText);
    const honeypot = (form.get("website_url") ?? "").trim();
    if (honeypot.length > 0) {
      // Silently accept bot honeypot submissions without persisting or alerting
      return c.html(
        <Layout
          title={`Claim Received: ${f.name} — California RCFE Catalog`}
          description={`Claim request received for ${f.name}.`}
          canonicalUrl={`${baseUrl}/facility/${f.cdss_facility_number}`}
          robotsMeta="noindex, nofollow"
        >
          <ClaimPage profile={profile} submitted={{ status: "honeypot" }} />
        </Layout>,
      );
    }

    const rawValues: Partial<ClaimFormValues> = {
      contact_name: form.get("contact_name") ?? "",
      role: (form.get("role") ?? "administrator") as ClaimSubmitterRole,
      email: form.get("email") ?? "",
      phone: form.get("phone") ?? "",
      open_beds: form.get("open_beds") ?? "",
      monthly_rate_range: form.get("monthly_rate_range") ?? "",
      notes: form.get("notes") ?? "",
      attestation: form.get("attestation") === "yes",
    };

    const parsed = ClaimSubmissionSchema.safeParse({
      contact_name: rawValues.contact_name,
      role: form.get("role") ?? "",
      email: rawValues.email,
      phone: rawValues.phone,
      open_beds: rawValues.open_beds,
      monthly_rate_range: rawValues.monthly_rate_range,
      notes: rawValues.notes,
      attestation: form.get("attestation") ?? "",
    });

    if (!parsed.success) {
      const errorMessage = parsed.error.issues.map((i) => i.message).join(" ");
      return c.html(
        <Layout
          title={`Claim Listing: ${f.name} — California RCFE Catalog`}
          description={`Claim listing validation error for ${f.name}.`}
          canonicalUrl={`${baseUrl}/facility/${f.cdss_facility_number}`}
          robotsMeta="noindex, nofollow"
        >
          <ClaimPage profile={profile} values={rawValues} errorMessage={errorMessage} />
        </Layout>,
        400,
      );
    }

    if (!repo.createFacilityClaimRequest) {
      return c.html(
        <Layout
          title={`Claim Listing: ${f.name} — California RCFE Catalog`}
          description={`Claim capture temporarily unavailable.`}
          canonicalUrl={`${baseUrl}/facility/${f.cdss_facility_number}`}
          robotsMeta="noindex, nofollow"
        >
          <ClaimPage
            profile={profile}
            values={rawValues}
            errorMessage="Claim submissions are temporarily unavailable. Please try again shortly."
          />
        </Layout>,
        503,
      );
    }

    const meta = extractRequestMeta(c.req.raw.headers);
    const submitterIpHash = await hashIpForClaimLimit(meta.ip);
    const result = await repo.createFacilityClaimRequest({
      cdssFacilityNumber: f.cdss_facility_number,
      contactName: parsed.data.contact_name,
      role: parsed.data.role,
      email: parsed.data.email,
      phone: parsed.data.phone,
      openBeds: parsed.data.open_beds,
      monthlyRateRange: parsed.data.monthly_rate_range,
      notes: parsed.data.notes,
      submitterIpHash,
      userAgent: meta.userAgent,
    });

    if (result.status === "rate_limited") {
      return c.html(
        <Layout
          title={`Claim Listing: ${f.name} — California RCFE Catalog`}
          description={`Too many claim requests.`}
          canonicalUrl={`${baseUrl}/facility/${f.cdss_facility_number}`}
          robotsMeta="noindex, nofollow"
        >
          <ClaimPage
            profile={profile}
            values={rawValues}
            errorMessage="Too many claim requests were submitted from this network in the last 24 hours. Please try again tomorrow."
          />
        </Layout>,
        429,
      );
    }

    if (result.status === "not_found") {
      return c.text("Facility not found.", 404);
    }

    const waitUntil = getSafeWaitUntil(c);
    if (result.status === "created") {
      // Strictly PII-free PostHog event (never sends contact name, email, or phone)
      analytics.capture(
        "facility_claim_submitted",
        {
          channel: "html",
          cdss_facility_number: f.cdss_facility_number,
          county: f.location.county,
          city: f.location.city,
          license_status: f.license_status,
          accepts_alw_medi_cal: f.accepts_alw_medi_cal,
          role: parsed.data.role,
          has_open_beds: parsed.data.open_beds !== null,
          phone_matches_cdss: result.phoneMatchesCdss,
        },
        meta,
        waitUntil,
      );

      if (options.sendClaimEmail) {
        const dossierUrl = `${baseUrl}/facility/${f.cdss_facility_number}`;
        const subject = `[RCFE Claim #${result.id}] ${f.name} (${f.location.city ?? f.location.county ?? "CA"})`;
        const openBedsLabel = parsed.data.open_beds !== null ? String(parsed.data.open_beds) : "Not provided";
        const rateLabel = parsed.data.monthly_rate_range ?? "Not provided";
        const notesLabel = parsed.data.notes ?? "None";
        const phoneMatchLabel = result.phoneMatchesCdss
          ? "YES (matches official CDSS phone)"
          : "NO (verify by calling official CDSS phone below)";

        const textLines = [
          `New Facility Owner Claim #${result.id}`,
          ``,
          `Facility: ${f.name}`,
          `CDSS License #: ${f.cdss_facility_number}`,
          `Status: ${f.license_status} | Licensed Beds: ${f.capacity ?? "Unspecified"}`,
          `Location: ${[f.location.address, f.location.city, f.location.county ? `${f.location.county} County` : null].filter(Boolean).join(", ")}`,
          `Dossier: ${dossierUrl}`,
          ``,
          `Submitted By:`,
          `  Name: ${parsed.data.contact_name}`,
          `  Role: ${parsed.data.role}`,
          `  Email: ${parsed.data.email}`,
          `  Phone: ${parsed.data.phone}`,
          `  CDSS Phone Match: ${phoneMatchLabel}`,
          `  Open Beds Reported: ${openBedsLabel}`,
          `  Monthly Rate Range: ${rateLabel}`,
          `  Notes: ${notesLabel}`,
          ``,
          `Official CDSS Record (for 2-minute callback verification):`,
          `  CDSS Phone: ${f.phone ?? "Not listed"}`,
          `  CDSS Administrator: ${f.administrator ?? "Not listed"}`,
          `  CDSS Licensee: ${f.licensee ?? "Not listed"}`,
        ].join("\n");

        const html = [
          `<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;max-width:600px;color:#1C1917;line-height:1.5;">`,
          `<h2 style="margin:0 0 8px;color:#046B99;">New Facility Claim #${result.id}</h2>`,
          `<p style="margin:0 0 14px;"><strong>${escapeEmailHtml(f.name)}</strong> (CDSS #${escapeEmailHtml(f.cdss_facility_number)}) &middot; ${escapeEmailHtml(f.license_status)}</p>`,
          `<table style="border-collapse:collapse;width:100%;font-size:14px;margin-bottom:14px;">`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Contact Name</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(parsed.data.contact_name)} (${escapeEmailHtml(parsed.data.role)})</td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Email</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(parsed.data.email)}</td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Submitted Phone</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(parsed.data.phone)}</td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>CDSS Phone Match</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;"><strong>${escapeEmailHtml(phoneMatchLabel)}</strong></td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Official CDSS Phone</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(f.phone ?? "Not listed")}</td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>CDSS Admin / Licensee</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(f.administrator ?? "Not listed")} / ${escapeEmailHtml(f.licensee ?? "Not listed")}</td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Open Beds / Rate</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(openBedsLabel)} &middot; ${escapeEmailHtml(rateLabel)}</td></tr>`,
          `<tr><td style="padding:6px 8px;border:1px solid #E5E2DC;background:#F3F1EC;"><strong>Notes</strong></td><td style="padding:6px 8px;border:1px solid #E5E2DC;">${escapeEmailHtml(notesLabel)}</td></tr>`,
          `</table>`,
          `<p style="margin:0;"><a href="${escapeEmailHtml(dossierUrl)}" style="color:#046B99;font-weight:600;">View Live Facility Dossier &rarr;</a></p>`,
          `</div>`,
        ].join("");

        const emailPromise = options
          .sendClaimEmail({
            subject,
            text: textLines,
            html,
            replyTo: parsed.data.email,
          })
          .catch(() => undefined);
        if (waitUntil) {
          waitUntil(emailPromise);
        } else {
          void emailPromise;
        }
      }

      if (options.claimWebhookUrl?.trim()) {
        const webhookUrl = options.claimWebhookUrl.trim();
        const summaryText = [
          `New RCFE Claim #${result.id}: ${f.name} (CDSS #${f.cdss_facility_number}, ${f.location.city ?? ""}, ${f.location.county ?? ""} County)`,
          `Role: ${parsed.data.role} | Open beds: ${parsed.data.open_beds ?? "unspecified"} | CDSS phone match: ${result.phoneMatchesCdss ? "YES" : "NO"}`,
          `Dossier: ${baseUrl}/facility/${f.cdss_facility_number}`,
        ].join("\n");
        const notifyPromise = fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: summaryText,
            content: summaryText,
            claim_id: result.id,
            cdss_facility_number: f.cdss_facility_number,
            phone_matches_cdss: result.phoneMatchesCdss,
          }),
        }).catch(() => undefined);
        if (waitUntil) {
          waitUntil(notifyPromise);
        } else {
          void notifyPromise;
        }
      }
    }

    return c.html(
      <Layout
        title={`Claim Received: ${f.name} — California RCFE Catalog`}
        description={`Claim request received for ${f.name}.`}
        canonicalUrl={`${baseUrl}/facility/${f.cdss_facility_number}`}
        robotsMeta="noindex, nofollow"
      >
        <ClaimPage
          profile={profile}
          submitted={{
            status: result.status,
            referenceId: result.id,
          }}
        />
      </Layout>,
    );
  });

  // Cities Index (/cities)
  app.get("/cities", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const cities = await repo.listActiveCities(1000);
    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    return c.html(
      <Layout
        title="California Senior Care Homes (RCFEs) by City — California RCFE Catalog"
        description={`Browse actively licensed Residential Care Facilities for the Elderly across ${cities.length} California cities with CDSS compliance histories and Medi-Cal ALW eligibility.`}
        canonicalUrl={`${baseUrl}/cities`}
      >
        <CitiesIndexPage cities={cities} />
      </Layout>,
    );
  });

  // Single City Directory (/city/:slug and /city/:slug.md + Accept: text/markdown)
  app.get("/city/:slugParam", async (c) => {
    const rawParam = c.req.param("slugParam");
    const isExplicitMarkdown = rawParam.endsWith(".md");
    const wantsMarkdown = isExplicitMarkdown || prefersMarkdown(c.req.header("accept"));
    const slug = (isExplicitMarkdown ? rawParam.slice(0, -3) : rawParam).toLowerCase();
    const offsetRaw = Number.parseInt(c.req.query("offset") ?? "0", 10);
    const offset = Number.isFinite(offsetRaw) && offsetRaw >= 0 ? offsetRaw : 0;
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);

    const summary = await repo.getCityCatalogSummaryBySlug(slug);
    if (!summary) {
      if (wantsMarkdown) return c.text(`City not found: ${slug}`, 404);
      return c.html(
        <Layout
          title="City Not Found — California RCFE Catalog"
          description="California city not found."
          canonicalUrl={`${baseUrl}/cities`}
        >
          <h1>City Not Found</h1>
          <p>
            No facilities found for "{slug}". <a href="/cities">Browse all California cities.</a>
          </p>
        </Layout>,
        404,
      );
    }

    const displayCity = formatCityDisplayName(summary.city);
    const page = await repo.searchFacilitiesPage({
      city: summary.city,
      licenseStatus: "Licensed",
      sortBy: "cleanest_compliance",
      limit: 20,
      offset,
    });

    analytics.capture(
      "city_viewed",
      {
        city: summary.city,
        slug: summary.slug,
        county: summary.primaryCounty,
        licensed_count: summary.totals.licensed,
        channel: wantsMarkdown ? "markdown" : "html",
      },
      extractRequestMeta(c.req.raw.headers),
      getSafeWaitUntil(c),
    );

    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    c.header("Vary", "Accept");
    c.header("Link", `<${baseUrl}/city/${summary.slug}.md>; rel="alternate"; type="text/markdown"`);

    if (wantsMarkdown) {
      c.header("Content-Type", "text/markdown; charset=utf-8");
      return c.body(renderCityMarkdown(summary, displayCity, page.hits, baseUrl));
    }

    const jsonLdBlocks = buildCityJsonLd(summary, displayCity, baseUrl);
    return c.html(
      <Layout
        title={`${displayCity}, CA Senior Care & Board-and-Care Homes (RCFEs) — California RCFE Catalog`}
        description={`Compare ${summary.totals.licensed} actively licensed senior care homes in ${displayCity}, CA (${summary.totals.smallBoardAndCareLicensed} small 1–6 bed homes, ${summary.totals.zeroTypeALicensed} with zero Type A citations, ${summary.totals.alwLicensed} Medi-Cal ALW).`}
        canonicalUrl={`${baseUrl}/city/${summary.slug}`}
        markdownAlternateUrl={`${baseUrl}/city/${summary.slug}.md`}
        jsonLdBlocks={jsonLdBlocks}
      >
        <CityDetailPage summary={summary} displayCity={displayCity} page={page} />
      </Layout>,
    );
  });

  // California Regulatory Guides Index (/guides)
  app.get("/guides", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const summary = await repo.getCountyCatalogSummary();
    const guides = buildRegulatoryGuides(summary);
    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    return c.html(
      <Layout
        title="California RCFE Licensing & Compliance Guides — California RCFE Catalog"
        description="Authoritative California senior care guides covering Type A vs. Type B citations, Medi-Cal Assisted Living Waiver (ALW), and 6-bed board-and-care vs. assisted living."
        canonicalUrl={`${baseUrl}/guides`}
      >
        <GuidesIndexPage guides={guides} />
      </Layout>,
    );
  });

  // Single Regulatory Guide (/guides/:slug and /guides/:slug.md + Accept: text/markdown)
  app.get("/guides/:slugParam", async (c) => {
    const rawParam = c.req.param("slugParam");
    const isExplicitMarkdown = rawParam.endsWith(".md");
    const wantsMarkdown = isExplicitMarkdown || prefersMarkdown(c.req.header("accept"));
    const slug = (isExplicitMarkdown ? rawParam.slice(0, -3) : rawParam).toLowerCase();
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);

    const summary = await repo.getCountyCatalogSummary();
    const guides = buildRegulatoryGuides(summary);
    const guide = guides.find((g) => g.slug === slug);

    if (!guide) {
      if (wantsMarkdown) return c.text("Guide not found.", 404);
      return c.html(
        <Layout
          title="Guide Not Found — California RCFE Catalog"
          description="Regulatory guide not found."
          canonicalUrl={`${baseUrl}/guides`}
        >
          <h1>Guide Not Found</h1>
          <p>
            That regulatory guide was not found. <a href="/guides">Browse all California RCFE guides.</a>
          </p>
        </Layout>,
        404,
      );
    }

    analytics.capture(
      "guide_viewed",
      {
        slug: guide.slug,
        channel: wantsMarkdown ? "markdown" : "html",
      },
      extractRequestMeta(c.req.raw.headers),
      getSafeWaitUntil(c),
    );

    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    c.header("Vary", "Accept");
    c.header("Link", `<${baseUrl}/guides/${guide.slug}.md>; rel="alternate"; type="text/markdown"`);

    if (wantsMarkdown) {
      c.header("Content-Type", "text/markdown; charset=utf-8");
      return c.body(renderGuideMarkdown(guide, baseUrl));
    }

    const [insights] = await Promise.all([repo.getStatewideInsights()]);
    const otherGuides = guides.filter((g) => g.slug !== guide.slug);
    const jsonLdBlocks = buildGuideJsonLd(guide, baseUrl);
    return c.html(
      <Layout
        title={`${guide.title} — California RCFE Catalog`}
        description={guide.description}
        canonicalUrl={`${baseUrl}/guides/${guide.slug}`}
        markdownAlternateUrl={`${baseUrl}/guides/${guide.slug}.md`}
        jsonLdBlocks={jsonLdBlocks}
      >
        <GuideDetailPage guide={guide} otherGuides={otherGuides} insights={insights} />
      </Layout>,
    );
  });

  // Dedicated Full-Screen Interactive California Map Explorer (/map)
  app.get("/map", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const summary = await repo.getCountyCatalogSummary();

    analytics.capture(
      "map_explorer_viewed",
      {
        channel: "html",
        county: c.req.query("county") ?? null,
        city: c.req.query("city") ?? null,
        alw_only: c.req.query("alw_only") === "true",
        zero_type_a: c.req.query("zero_type_a") === "true",
      },
      extractRequestMeta(c.req.raw.headers),
      getSafeWaitUntil(c),
    );

    c.header("Cache-Control", "public, max-age=300, s-maxage=14400, stale-while-revalidate=86400");
    return c.html(
      <Layout
        title="California Senior Care Interactive Map (RCFEs & Medi-Cal ALW) — California RCFE Catalog"
        description={`Interactive map of ${summary.totals.geocoded.toLocaleString("en-US")} geocoded California Residential Care Facilities for the Elderly with live CDSS Type A/B citation filters, bed size tiers, and Medi-Cal ALW overlays.`}
        canonicalUrl={`${baseUrl}/map`}
        jsonLdBlocks={[buildDatasetJsonLd(baseUrl, summary)]}
        fullBleedMain
        lastSyncedDate={summary.lastSuccessfulSyncAt ? summary.lastSuccessfulSyncAt.slice(0, 10) : undefined}
      >
        <MapExplorerPage summary={summary} />
      </Layout>,
    );
  });

  // California Senior Care Data Atlas (/insights and /insights.md + Accept: text/markdown)
  const serveInsights = async (c: Context, explicitMarkdown: boolean) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const wantsMarkdown = explicitMarkdown || prefersMarkdown(c.req.header("accept"));
    const [summary, insights] = await Promise.all([
      repo.getCountyCatalogSummary(),
      repo.getStatewideInsights(),
    ]);

    analytics.capture(
      "insights_viewed",
      {
        channel: wantsMarkdown ? "markdown" : "html",
        content_negotiated: !explicitMarkdown && wantsMarkdown,
      },
      extractRequestMeta(c.req.raw.headers),
      getSafeWaitUntil(c),
    );

    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    c.header("Vary", "Accept");
    c.header("Link", `<${baseUrl}/insights.md>; rel="alternate"; type="text/markdown"`);

    if (wantsMarkdown) {
      c.header("Content-Type", "text/markdown; charset=utf-8");
      return c.body(renderInsightsMarkdown(insights, baseUrl));
    }

    return c.html(
      <Layout
        title="California Senior Care Data Atlas (58 Counties, Beds & Title 22 Citations) — California RCFE Catalog"
        description={`Interactive 58-county map, licensed beds vs. small-home split, Medi-Cal ALW coverage across ${insights.totals.countiesWithAlw} counties, and the top 10 most cited California Title 22 senior care regulations.`}
        canonicalUrl={`${baseUrl}/insights`}
        markdownAlternateUrl={`${baseUrl}/insights.md`}
        jsonLdBlocks={[buildDatasetJsonLd(baseUrl, summary)]}
      >
        <InsightsPage insights={insights} />
      </Layout>,
    );
  };
  app.get("/insights", (c) => serveInsights(c, false));
  app.get("/insights.md", (c) => serveInsights(c, true));

  // Shareable Side-by-Side Facility Comparison Matrix (/compare and /compare.md + Accept: text/markdown)
  const serveCompare = async (c: Context, explicitMarkdown: boolean) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const wantsMarkdown = explicitMarkdown || prefersMarkdown(c.req.header("accept"));
    const rawIdsParam = (c.req.query("ids") ?? "").trim();
    const rawIds = rawIdsParam
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);

    const result = await repo.compareFacilities(rawIds);
    const normalizedIdsStr = result.facilities.map((f) => f.cdss_facility_number).join(",");
    const shareUrl = normalizedIdsStr
      ? `${baseUrl}/compare?ids=${encodeURIComponent(normalizedIdsStr)}`
      : `${baseUrl}/compare`;
    const mdAlternateUrl = normalizedIdsStr
      ? `${baseUrl}/compare.md?ids=${encodeURIComponent(normalizedIdsStr)}`
      : `${baseUrl}/compare.md`;

    if (result.facilities.length > 0) {
      analytics.capture(
        "facilities_compared",
        {
          channel: wantsMarkdown ? "markdown" : "html",
          facility_count: result.facilities.length,
          facility_ids: result.facilities.map((f) => f.cdss_facility_number),
        },
        extractRequestMeta(c.req.raw.headers),
        getSafeWaitUntil(c),
      );
    }

    c.header("Cache-Control", "public, max-age=300, s-maxage=14400, stale-while-revalidate=86400");
    c.header("Vary", "Accept");
    c.header("Link", `<${mdAlternateUrl}>; rel="alternate"; type="text/markdown"`);

    if (wantsMarkdown) {
      c.header("Content-Type", "text/markdown; charset=utf-8");
      return c.body(renderCompareMarkdown(result, baseUrl));
    }

    const title =
      result.facilities.length > 0
        ? `Compare ${result.facilities.length} California RCFEs — California RCFE Catalog`
        : "Compare California Senior Care Homes Side by Side — California RCFE Catalog";

    return c.html(
      <Layout
        title={title}
        description="Side-by-side comparison of California senior care homes (RCFEs) on CDSS license status, bed capacity, Type A/B citations, substantiated complaints, and Medi-Cal ALW eligibility."
        canonicalUrl={shareUrl}
        markdownAlternateUrl={mdAlternateUrl}
      >
        <ComparePage result={result} shareUrl={shareUrl} rawIdsParam={rawIdsParam} />
      </Layout>,
    );
  };
  app.get("/compare", (c) => serveCompare(c, false));
  app.get("/compare.md", (c) => serveCompare(c, true));

  // Counties Index (/counties)
  app.get("/counties", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const counties = await repo.listTopCounties(58);
    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    return c.html(
      <Layout
        title="California RCFEs by County — California RCFE Catalog"
        description="Browse licensed California Residential Care Facilities for the Elderly across all 58 counties."
        canonicalUrl={`${baseUrl}/counties`}
      >
        <CountiesIndexPage counties={counties} />
      </Layout>,
    );
  });

  // Single County Directory (/county/:slug and /county/:slug.md + Accept: text/markdown)
  app.get("/county/:slugParam", async (c) => {
    const rawParam = c.req.param("slugParam");
    const isExplicitMarkdown = rawParam.endsWith(".md");
    const wantsMarkdown = isExplicitMarkdown || prefersMarkdown(c.req.header("accept"));
    const slug = (isExplicitMarkdown ? rawParam.slice(0, -3) : rawParam).toLowerCase();
    const countyName = slugToCounty(slug);
    const offsetRaw = Number.parseInt(c.req.query("offset") ?? "0", 10);
    const offset = Number.isFinite(offsetRaw) && offsetRaw >= 0 ? offsetRaw : 0;
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);

    const [summary, page] = await Promise.all([
      repo.getCountyCatalogSummary(countyName),
      repo.searchFacilitiesPage({
        county: countyName,
        licenseStatus: "Licensed",
        sortBy: "cleanest_compliance",
        limit: 20,
        offset,
      }),
    ]);

    if (summary.totals.totalFacilities === 0) {
      if (wantsMarkdown) return c.text(`County not found: ${countyName}`, 404);
      return c.html(
        <Layout
          title="County Not Found — California RCFE Catalog"
          description="California county not found."
          canonicalUrl={`${baseUrl}/counties`}
        >
          <h1>County Not Found</h1>
          <p>
            No facilities found for "{countyName}". <a href="/counties">Browse all California counties.</a>
          </p>
        </Layout>,
        404,
      );
    }

    c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
    c.header("Vary", "Accept");
    c.header("Link", `<${baseUrl}/county/${slug}.md>; rel="alternate"; type="text/markdown"`);

    if (wantsMarkdown) {
      c.header("Content-Type", "text/markdown; charset=utf-8");
      return c.body(renderCountyMarkdown(formatCityDisplayName(countyName), slug, summary, page.hits, baseUrl));
    }

    return c.html(
      <Layout
        title={`${countyName} County RCFEs — California RCFE Catalog`}
        description={`Browse ${summary.totals.licensed} actively licensed RCFEs in ${countyName} County, California with verified CDSS compliance histories and Medi-Cal ALW eligibility.`}
        canonicalUrl={`${baseUrl}/county/${slug}`}
        markdownAlternateUrl={`${baseUrl}/county/${slug}.md`}
      >
        <CountyDetailPage countyName={countyName} slug={slug} summary={summary} page={page} />
      </Layout>,
    );
  });

  // Homepage & SSR Search Directory (/) — supports RFC 8288 Link discovery headers + Accept: text/markdown
  app.get("/", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const rawQuery = c.req.query();
    const wantsMarkdown = Object.keys(rawQuery).length === 0 && prefersMarkdown(c.req.header("accept"));

    const summary = await repo.getCountyCatalogSummary();

    c.header("Vary", "Accept");
    c.header(
      "Link",
      [
        `<${baseUrl}/.well-known/api-catalog>; rel="api-catalog"`,
        `<${baseUrl}/.well-known/mcp/server-card.json>; rel="describedby"; type="application/json"`,
        `<${baseUrl}/openapi.json>; rel="service-desc"; type="application/openapi+json"`,
        `<${baseUrl}/llms.txt>; rel="alternate"; type="text/markdown"`,
      ].join(", "),
    );

    if (wantsMarkdown) {
      c.header("Cache-Control", "public, max-age=300, s-maxage=86400, stale-while-revalidate=86400");
      c.header("Content-Type", "text/markdown; charset=utf-8");
      return c.body(renderLlmsTxt(baseUrl, summary));
    }

    const parsed = SearchQueryParamsSchema.safeParse(rawQuery);

    let params = SearchQueryParamsSchema.parse({ license_status: "Licensed", limit: 20 });
    let validationError: string | undefined;
    if (parsed.success) {
      params = parsed.data;
    } else {
      validationError = parsed.error.issues.map((i) => i.message).join("; ");
    }

    const isUnfilteredHome = Object.keys(rawQuery).length === 0;
    const [page, insights] = await Promise.all([
      repo.searchFacilitiesPage(toFacilitySearchFilter(params)),
      isUnfilteredHome ? repo.getStatewideInsights() : Promise.resolve(undefined),
    ]);
    const webMcpContracts = buildSearchWebMcpContracts(baseUrl);

    if (!isUnfilteredHome) {
      analytics.capture(
        "directory_searched",
        {
          channel: "html",
          county: params.county ?? null,
          city: params.city ?? null,
          zip: params.zip ?? null,
          radius_miles: params.radius_miles ?? null,
          max_capacity: params.max_capacity ?? null,
          alw_only: params.alw_only ?? null,
          zero_type_a: params.zero_type_a ?? null,
          result_count: page.totalMatching,
        },
        extractRequestMeta(c.req.raw.headers),
        getSafeWaitUntil(c),
      );
    }

    c.header("Cache-Control", "public, max-age=60, s-maxage=14400, stale-while-revalidate=86400");
    return c.html(
      <Layout
        title="California RCFE Catalog — Verified CDSS Senior Care Licensing & Compliance"
        description={`Search all ${summary.totals.totalFacilities.toLocaleString("en-US")} California Residential Care Facilities for the Elderly with live CDSS citations, PostGIS radius search, and Medi-Cal ALW filters.`}
        canonicalUrl={`${baseUrl}/`}
        markdownAlternateUrl={`${baseUrl}/llms.txt`}
        jsonLdBlocks={[buildWebsiteJsonLd(baseUrl), buildDatasetJsonLd(baseUrl, summary)]}
        webMcpContracts={webMcpContracts}
        fullBleedMain
        lastSyncedDate={summary.lastSuccessfulSyncAt ? summary.lastSuccessfulSyncAt.slice(0, 10) : undefined}
      >
        <HomePage
          summary={summary}
          page={page}
          params={params}
          validationError={validationError}
          insights={insights}
          showVisualHighlights={isUnfilteredHome}
        />
      </Layout>,
    );
  });

  return app;
}
