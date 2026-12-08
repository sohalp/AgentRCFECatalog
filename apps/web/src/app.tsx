import { normalizeFacilityNumber } from "@rcfe/shared";
import { Hono } from "hono";
import { buildFacilityJsonLd, buildWebsiteJsonLd } from "./agent/jsonld.js";
import { renderFacilityMarkdown, renderLlmsFullTxt, renderLlmsTxt } from "./agent/markdown.js";
import { buildOpenApiSpec } from "./agent/openapi.js";
import { buildFacilityWebMcpContracts, buildSearchWebMcpContracts } from "./agent/webmcp.js";
import { SearchQueryParamsSchema, toFacilitySearchFilter } from "./query-params.js";
import { slugToCounty, type WebRepository } from "./repository.js";
import { CountiesIndexPage, CountyDetailPage } from "./ui/CountiesPage.js";
import { FacilityPage } from "./ui/FacilityPage.js";
import { HomePage } from "./ui/HomePage.js";
import { Layout } from "./ui/Layout.js";
import { DESIGN_SYSTEM_CSS } from "./ui/styles.js";

function resolveBaseUrl(reqUrl: string, configuredBaseUrl?: string): string {
  if (configuredBaseUrl) return configuredBaseUrl.replace(/\/+$/, "");
  const u = new URL(reqUrl);
  return `${u.protocol}//${u.host}`;
}

export function createWebApp(repo: WebRepository, options: { baseUrl?: string } = {}): Hono {
  const app = new Hono();

  // Static design-system CSS
  app.get("/assets/styles.css", (c) => {
    c.header("Content-Type", "text/css; charset=utf-8");
    c.header("Cache-Control", "public, max-age=3600");
    return c.body(DESIGN_SYSTEM_CSS);
  });

  // Health endpoint
  app.get("/health", (c) =>
    c.json({
      status: "ok",
      service: "california-rcfe-web",
      version: "0.1.0",
    }),
  );

  // Agent readability indexes: /llms.txt and /llms-full.txt
  app.get("/llms.txt", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const summary = await repo.getCountyCatalogSummary();
    c.header("Content-Type", "text/plain; charset=utf-8");
    return c.body(renderLlmsTxt(baseUrl, summary));
  });

  app.get("/llms-full.txt", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const summary = await repo.getCountyCatalogSummary();
    c.header("Content-Type", "text/plain; charset=utf-8");
    return c.body(renderLlmsFullTxt(baseUrl, summary));
  });

  // OpenAPI 3.1 Specification
  app.get("/openapi.json", (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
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
    return c.json({
      status_warning: profile.statusWarning,
      facility: profile.facility,
      recent_inspections: profile.recentInspections,
      recent_complaints: profile.recentComplaints,
    });
  });

  // REST API v1: Statewide or county stats
  app.get("/api/v1/stats", async (c) => {
    const county = c.req.query("county");
    const summary = await repo.getCountyCatalogSummary(county);
    return c.json({
      scope: summary.scopeCounty ? `${summary.scopeCounty} COUNTY, CA` : "STATEWIDE CALIFORNIA",
      last_cdss_sync_at: summary.lastSuccessfulSyncAt,
      totals: {
        total_facilities: summary.totals.totalFacilities,
        licensed: summary.totals.licensed,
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
    });
  });

  // Facility Markdown mirror (/facility/:id.md) AND Canonical SSR HTML (/facility/:id)
  app.get("/facility/:idParam", async (c) => {
    const rawParam = c.req.param("idParam");
    const isMarkdown = rawParam.endsWith(".md");
    const stripped = isMarkdown ? rawParam.slice(0, -3) : rawParam;
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);

    if (!/^\d{7,10}$/.test(stripped)) {
      if (isMarkdown) {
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
    const profile = await repo.getDetailedFacilityProfile(normalizedId);

    if (!profile) {
      if (isMarkdown) {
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

    if (isMarkdown) {
      c.header("Content-Type", "text/markdown; charset=utf-8");
      return c.body(renderFacilityMarkdown(profile, baseUrl));
    }

    const f = profile.facility;
    const jsonLdBlocks = buildFacilityJsonLd(profile, baseUrl);
    const webMcpContracts = buildFacilityWebMcpContracts(baseUrl, f.cdss_facility_number);

    return c.html(
      <Layout
        title={`${f.name} (CDSS #${f.cdss_facility_number}) — California RCFE Catalog`}
        description={`${f.name} in ${f.location.city ?? f.location.county ?? "California"} — License Status: ${f.license_status}, Capacity: ${f.capacity ?? "unspecified"} beds, Type A Citations: ${f.compliance_summary_reported.type_a_citations}.`}
        canonicalUrl={`${baseUrl}/facility/${f.cdss_facility_number}`}
        markdownAlternateUrl={`${baseUrl}/facility/${f.cdss_facility_number}.md`}
        jsonLdBlocks={jsonLdBlocks}
        webMcpContracts={webMcpContracts}
      >
        <FacilityPage profile={profile} />
      </Layout>,
    );
  });

  // Counties Index (/counties)
  app.get("/counties", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const counties = await repo.listTopCounties(58);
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

  // Single County Directory (/county/:slug)
  app.get("/county/:slug", async (c) => {
    const slug = c.req.param("slug").toLowerCase();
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

    return c.html(
      <Layout
        title={`${countyName} County RCFEs — California RCFE Catalog`}
        description={`Browse ${summary.totals.licensed} actively licensed RCFEs in ${countyName} County, California with verified CDSS compliance histories and Medi-Cal ALW eligibility.`}
        canonicalUrl={`${baseUrl}/county/${slug}`}
      >
        <CountyDetailPage countyName={countyName} slug={slug} summary={summary} page={page} />
      </Layout>,
    );
  });

  // Homepage & SSR Search Directory (/)
  app.get("/", async (c) => {
    const baseUrl = resolveBaseUrl(c.req.url, options.baseUrl);
    const rawQuery = c.req.query();
    const parsed = SearchQueryParamsSchema.safeParse(rawQuery);

    const summary = await repo.getCountyCatalogSummary();

    let params = SearchQueryParamsSchema.parse({ license_status: "Licensed", limit: 20 });
    let validationError: string | undefined;
    if (parsed.success) {
      params = parsed.data;
    } else {
      validationError = parsed.error.issues.map((i) => i.message).join("; ");
    }

    const page = await repo.searchFacilitiesPage(toFacilitySearchFilter(params));
    const webMcpContracts = buildSearchWebMcpContracts(baseUrl);

    return c.html(
      <Layout
        title="California RCFE Catalog — Verified CDSS Senior Care Licensing & Compliance"
        description="Search all 13,362 California Residential Care Facilities for the Elderly with live CDSS citations, PostGIS radius search, and Medi-Cal ALW filters."
        canonicalUrl={`${baseUrl}/`}
        jsonLdBlocks={[buildWebsiteJsonLd(baseUrl)]}
        webMcpContracts={webMcpContracts}
      >
        <HomePage summary={summary} page={page} params={params} validationError={validationError} />
      </Layout>,
    );
  });

  return app;
}
