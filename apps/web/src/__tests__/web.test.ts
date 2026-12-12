import { buildStatusWarning } from "@rcfe/db";
import { serializeCanonicalFacility, type CanonicalFacility } from "@rcfe/shared";
import { describe, expect, it } from "vitest";
import { createWebApp } from "../app.js";
import type { WebRepository } from "../repository.js";

function makeFacility(opts: {
  id: string;
  name: string;
  status?: "Licensed" | "Probation" | "Closed";
  alw?: boolean;
  capacity?: number;
}): CanonicalFacility {
  return serializeCanonicalFacility(
    {
      cdssFacilityNumber: opts.id,
      name: opts.name,
      licenseStatus: opts.status ?? "Licensed",
      licenseFirstDate: "2018-05-15",
      closedDate: opts.status === "Closed" ? "2025-11-01" : null,
      facilityType: (opts.capacity ?? 6) <= 6 ? "RCFE_SMALL_BOARD_AND_CARE" : "RCFE_ASSISTED_LIVING",
      capacity: opts.capacity ?? 6,
      acceptsAlwMediCal: opts.alw ?? false,
      licensee: `${opts.name} LLC`,
      administrator: "Jane Doe",
      phone: "(916) 555-0100",
      regionalOffice: "59",
      address: "2705 LUPINE CT",
      city: "ROCKLIN",
      county: "PLACER",
      state: "CA",
      zip: "95677",
      lat: 38.7945,
      lng: -121.2224,
      lastVisitDate: "2026-04-22",
      totalVisits: 5,
      inspectTypeA: 0,
      inspectTypeB: 1,
      otherTypeA: 0,
      otherTypeB: 0,
      complaintTypeA: 0,
      complaintTypeB: 0,
      substantiatedAllegations: 1,
      inconclusiveAllegations: 0,
      unsubstantiatedAllegations: 0,
      lastVerifiedAt: "2026-12-07T04:26:16.261Z",
    },
    [{ rawCode: "87224(a)", pocDate: "2025-07-04" }],
    [{ complaintDate: "2025-06-01", substantiatedCount: 1, typeACount: 0, typeBCount: 1 }],
  );
}

function createFakeWebRepo(): WebRepository {
  const f1 = makeFacility({ id: "312700311", name: "ABOUTLIFE CARE FACILITY" });
  const f2 = makeFacility({ id: "347000111", name: "SUNRISE ALW HOME", alw: true });
  const f3 = makeFacility({ id: "198603445", name: "PROBATION CARE HOME", status: "Probation" });
  const all = [f1, f2, f3];
  const byId = new Map(all.map((f) => [f.cdss_facility_number, f]));

  return {
    async searchFacilitiesPage(filter) {
      const filtered = all.filter((f) => {
        if (filter.licenseStatus && filter.licenseStatus !== "ALL" && f.license_status !== filter.licenseStatus) {
          return false;
        }
        if (filter.alwOnly && !f.accepts_alw_medi_cal) return false;
        return true;
      });
      return {
        totalMatching: filtered.length,
        limit: filter.limit ?? 20,
        offset: filter.offset ?? 0,
        searchCenter: filter.radiusMiles
          ? { lat: 38.7907, lng: -121.2358, resolvedFrom: "city_centroid", label: "Rocklin, CA" }
          : null,
        hits: filtered.map((facility, i) => ({
          distanceMiles: filter.radiusMiles ? Number((0.7 + i * 0.5).toFixed(2)) : null,
          facility,
        })),
      };
    },
    async getCanonicalFacilityByNumber(id) {
      return byId.get(id) ?? null;
    },
    async getDetailedFacilityProfile(id) {
      const facility = byId.get(id);
      if (!facility) return null;
      return {
        facility,
        statusWarning: buildStatusWarning(facility.license_status),
        recentInspections: [{ visitDate: "2026-04-22", visitCategory: "inspection" }],
        recentComplaints: [
          {
            complaintDate: "2025-06-01",
            substantiatedCount: 1,
            inconclusiveCount: 0,
            unsubstantiatedCount: 0,
            unfoundedCount: 0,
            typeACount: 0,
            typeBCount: 1,
          },
        ],
      };
    },
    async compareFacilities(ids) {
      return {
        requestedIds: [...ids],
        missingIds: ids.filter((id) => !byId.has(id)),
        facilities: ids.map((id) => byId.get(id)).filter((f): f is CanonicalFacility => Boolean(f)),
      };
    },
    async getCountyCatalogSummary(county) {
      return {
        scopeCounty: county ? county.toUpperCase() : null,
        totals: {
          totalFacilities: 13362,
          licensed: 8632,
          probation: 24,
          pending: 934,
          closed: 3772,
          smallBoardAndCareLicensed: 6500,
          assistedLivingLicensed: 2000,
          ccrcLicensed: 132,
          alwParticipants: 1090,
          alwLicensed: 1050,
          geocoded: 13034,
        },
        lastSuccessfulSyncAt: "2026-12-07T04:29:39.004Z",
      };
    },
    async listTopCounties() {
      return [
        { county: "PLACER", slug: "placer", total: 375, licensed: 240, alwLicensed: 0 },
        { county: "SACRAMENTO", slug: "sacramento", total: 1121, licensed: 700, alwLicensed: 77 },
      ];
    },
    async listActiveCities() {
      return [
        {
          city: "ROCKLIN",
          slug: "rocklin",
          primaryCounty: "PLACER",
          total: 42,
          licensed: 30,
          smallBoardAndCareLicensed: 26,
          alwLicensed: 0,
        },
        {
          city: "SACRAMENTO",
          slug: "sacramento",
          primaryCounty: "SACRAMENTO",
          total: 520,
          licensed: 350,
          smallBoardAndCareLicensed: 310,
          alwLicensed: 45,
        },
      ];
    },
    async getCityCatalogSummaryBySlug(slug) {
      if (slug !== "rocklin") return null;
      return {
        city: "ROCKLIN",
        slug: "rocklin",
        primaryCounty: "PLACER",
        totals: {
          totalFacilities: 42,
          licensed: 30,
          probation: 0,
          pending: 2,
          closed: 10,
          smallBoardAndCareLicensed: 26,
          assistedLivingLicensed: 4,
          ccrcLicensed: 0,
          alwLicensed: 0,
          zeroTypeALicensed: 29,
          geocoded: 41,
        },
        lastSuccessfulSyncAt: "2026-12-09T14:00:11.743Z",
      };
    },
    async countAllFacilities() {
      return 3;
    },
    async listFacilitySitemapPage(pageIndex) {
      if (pageIndex !== 0) return [];
      return all.map((f) => ({
        cdssFacilityNumber: f.cdss_facility_number,
        updatedAt: new Date("2026-12-07T04:26:16.261Z"),
      }));
    },
  };
}

function extractJsonLd(html: string): Array<Record<string, unknown>> {
  const matches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  return matches.map((m) => JSON.parse(m[1]!));
}

describe("@rcfe/web SSR, Agent Mirrors, OpenAPI 3.1 & Anti-Slop Contracts", () => {
  const app = createWebApp(createFakeWebRepo(), {
    baseUrl: "http://localhost:3000",
    mcpRegistryAuth: "v=MCPv1; k=ed25519; p=TEST_PUBLIC_KEY",
    indexNowKey: "testindexnowkey12345",
  });

  it("renders zero-JS SSR homepage with valid Website JSON-LD, WebMCP contract, and accessible labels", async () => {
    const res = await app.request("http://localhost:3000/");
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('lang="en"');
    expect(html).toContain('class="skip-link"');
    expect(html).toContain("ABOUTLIFE CARE FACILITY");
    expect(html).toContain("312700311");
    expect(html).toContain('type="application/webmcp+json"');

    // Every search control has a matching <label for="...">
    for (const id of ["city", "zip", "radius_miles", "county", "q", "max_capacity", "license_status", "sort_by", "zero_type_a", "alw_only"]) {
      expect(html).toContain(`for="${id}"`);
      expect(html).toContain(`id="${id}"`);
    }

    const jsonLd = extractJsonLd(html);
    expect(jsonLd).toHaveLength(2);
    expect(jsonLd[0]!["@type"]).toBe("WebSite");
    expect(jsonLd[1]!["@type"]).toBe("Dataset");
  });

  it("renders facility SSR dossier, valid LocalBusiness+FAQPage JSON-LD, and compact Markdown mirror", async () => {
    const [htmlRes, mdRes] = await Promise.all([
      app.request("http://localhost:3000/facility/312700311"),
      app.request("http://localhost:3000/facility/312700311.md"),
    ]);

    expect(htmlRes.status).toBe(200);
    expect(mdRes.status).toBe(200);
    expect(mdRes.headers.get("content-type")).toContain("text/markdown");

    const html = await htmlRes.text();
    const md = await mdRes.text();

    // JSON-LD has both LocalBusiness/MedicalBusiness and FAQPage
    const jsonLd = extractJsonLd(html);
    expect(jsonLd).toHaveLength(2);
    expect(jsonLd[0]!["@type"]).toEqual(["LocalBusiness", "MedicalBusiness"]);
    expect(jsonLd[1]!["@type"]).toBe("FAQPage");

    // Markdown mirror cuts byte size significantly vs HTML while preserving all core facts
    expect(md).toContain("ABOUTLIFE CARE FACILITY");
    expect(md).toContain("312700311");
    expect(md).toContain("Title 22 CCR § 87224(a)");
    expect(md).toContain("https://www.ccld.dss.ca.gov/carefacilitysearch/FacDetail/312700311");
    const savingsRatio = 1 - md.length / html.length;
    expect(savingsRatio).toBeGreaterThan(0.6);
  });

  it("displays prominent regulatory warning for Probation facilities and never 404s", async () => {
    const res = await app.request("http://localhost:3000/facility/198603445");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('role="alert"');
    expect(html).toContain("ON PROBATION");
  });

  it("serves /llms.txt, /llms-full.txt, valid OpenAPI 3.1, and REST v1 endpoints with 400/404 handling", async () => {
    const llms = await app.request("http://localhost:3000/llms.txt");
    expect(llms.status).toBe(200);
    expect(await llms.text()).toContain("/openapi.json");

    const llmsFull = await app.request("http://localhost:3000/llms-full.txt");
    expect(llmsFull.status).toBe(200);
    expect(await llmsFull.text()).toContain("1569.47");

    const openapiRes = await app.request("http://localhost:3000/openapi.json");
    expect(openapiRes.status).toBe(200);
    const spec = (await openapiRes.json()) as { openapi: string; paths: Record<string, unknown> };
    expect(spec.openapi).toBe("3.1.0");
    expect(Object.keys(spec.paths)).toEqual([
      "/api/v1/facilities",
      "/api/v1/facilities/{cdss_facility_number}",
      "/api/v1/stats",
    ]);

    const badSearch = await app.request("http://localhost:3000/api/v1/facilities?lat=38.79");
    expect(badSearch.status).toBe(400);

    const missingFac = await app.request("http://localhost:3000/api/v1/facilities/999999999");
    expect(missingFac.status).toBe(404);
  });

  it("enforces anti-slop CSS/HTML standards (no purple AI gradients or decorative emojis)", async () => {
    const [cssRes, htmlRes] = await Promise.all([
      app.request("http://localhost:3000/assets/styles.css"),
      app.request("http://localhost:3000/"),
    ]);
    const css = await cssRes.text();
    const html = await htmlRes.text();

    expect(css).toContain("tabular-nums");
    for (const banned of ["linear-gradient", "#6366f1", "#7c3aed", "#8b5cf6", "#a855f7"]) {
      expect(css.toLowerCase()).not.toContain(banned);
    }
    for (const emoji of ["🚀", "✨", "🔥", "💡"]) {
      expect(html).not.toContain(emoji);
    }
  });

  it("serves unified POST /mcp, robots.txt, XML sitemaps, security headers, and privacy-safe PostHog events", async () => {
    const capturedEvents: Array<{ url: string; body: Record<string, unknown> }> = [];
    const trackedApp = createWebApp(createFakeWebRepo(), {
      baseUrl: "https://rcfe.example.com",
      analytics: (await import("../analytics/posthog.js")).createPostHogTracker({
        apiKey: "phc_test_key",
        host: "https://us.i.posthog.com",
        fetchImpl: (async (url: string | URL | Request, init?: RequestInit) => {
          capturedEvents.push({
            url: String(url),
            body: JSON.parse(String(init?.body ?? "{}")),
          });
          return new Response(JSON.stringify({ status: 1 }), { status: 200 });
        }) as typeof fetch,
      }),
    });

    // Security headers + robots.txt + sitemaps
    const robots = await trackedApp.request("https://rcfe.example.com/robots.txt");
    expect(robots.status).toBe(200);
    expect(robots.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await robots.text()).toContain("Sitemap: https://rcfe.example.com/sitemap.xml");

    const smIndex = await trackedApp.request("https://rcfe.example.com/sitemap.xml");
    expect(smIndex.status).toBe(200);
    expect(await smIndex.text()).toContain("/sitemaps/facilities/1.xml");

    const smFac = await trackedApp.request("https://rcfe.example.com/sitemaps/facilities/1.xml");
    expect(smFac.status).toBe(200);
    expect(await smFac.text()).toContain("https://rcfe.example.com/facility/312700311");

    // Unified POST /mcp tool call
    const mcpRes = await trackedApp.request("https://rcfe.example.com/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "User-Agent": "Claude-User/1.0",
        "CF-Connecting-IP": "203.0.113.42",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "get_california_rcfe_stats",
          arguments: { county: "Placer" },
        },
      }),
    });
    expect(mcpRes.status).toBe(200);
    const mcpText = await mcpRes.text();
    expect(mcpText).toContain("PLACER COUNTY, CA");

    // Allow microtask queue for async PostHog fetch to resolve
    await new Promise((r) => setTimeout(r, 20));
    expect(capturedEvents).toHaveLength(1);
    const ev = capturedEvents[0]!.body as {
      event: string;
      distinct_id: string;
      properties: Record<string, unknown>;
    };
    expect(ev.event).toBe("mcp_tool_called");
    expect(ev.distinct_id).toMatch(/^anon_[a-f0-9]{24}$/);
    expect(ev.distinct_id).not.toContain("203.0.113.42");
    expect(ev.properties["ai_agent_family"]).toBe("claude");
    expect(ev.properties["tool_name"]).toBe("get_california_rcfe_stats");
  });

  it("serves SEP-2127 MCP Server Cards, city pages, 3 regulatory guides (+ .md), city sitemap, and Accept: text/markdown negotiation", async () => {
    // 1. MCP Server Cards at both well-known paths
    for (const cardPath of ["/.well-known/mcp/server-card.json", "/.well-known/mcp.json"]) {
      const cardRes = await app.request(`http://localhost:3000${cardPath}`);
      expect(cardRes.status).toBe(200);
      expect(cardRes.headers.get("access-control-allow-origin")).toBe("*");
      const card = (await cardRes.json()) as {
        $schema: string;
        name: string;
        version: string;
        description: string;
        remotes: Array<{ type: string; url: string }>;
      };
      expect(card.$schema).toContain("server-card.schema.json");
      expect(card.name).toBe("com.californiaresidentialcarefacility/california-rcfe-catalog");
      expect(card.remotes[0]).toMatchObject({
        type: "streamable-http",
        url: "http://localhost:3000/mcp",
      });
    }

    // 2. Accept: text/markdown content negotiation + Link/Vary headers on /facility/:id
    const htmlFacRes = await app.request("http://localhost:3000/facility/312700311", {
      headers: { Accept: "text/html,application/xhtml+xml,*/*;q=0.8" },
    });
    expect(htmlFacRes.headers.get("content-type")).toContain("text/html");
    expect(htmlFacRes.headers.get("vary")).toContain("Accept");
    expect(htmlFacRes.headers.get("link")).toContain('rel="alternate"; type="text/markdown"');

    const mdNegRes = await app.request("http://localhost:3000/facility/312700311", {
      headers: { Accept: "text/markdown" },
    });
    expect(mdNegRes.status).toBe(200);
    expect(mdNegRes.headers.get("content-type")).toContain("text/markdown");
    expect(await mdNegRes.text()).toContain("# ABOUTLIFE CARE FACILITY");

    // 3. City pages + city XML sitemap
    const citiesRes = await app.request("http://localhost:3000/cities");
    expect(citiesRes.status).toBe(200);
    expect(await citiesRes.text()).toContain("/city/rocklin");

    const rocklinRes = await app.request("http://localhost:3000/city/rocklin");
    expect(rocklinRes.status).toBe(200);
    const rocklinHtml = await rocklinRes.text();
    expect(rocklinHtml).toContain("Rocklin, CA Senior Care");
    const rocklinLd = extractJsonLd(rocklinHtml);
    expect(rocklinLd).toHaveLength(2);
    expect(rocklinLd[0]!["@type"]).toBe("CollectionPage");
    expect(rocklinLd[1]!["@type"]).toBe("FAQPage");

    const citiesSmRes = await app.request("http://localhost:3000/sitemaps/cities.xml");
    expect(citiesSmRes.status).toBe(200);
    expect(await citiesSmRes.text()).toContain("http://localhost:3000/city/rocklin");

    // 4. All 3 Regulatory Guides + Markdown mirrors + Article/FAQPage JSON-LD
    const guidesIdx = await app.request("http://localhost:3000/guides");
    expect(guidesIdx.status).toBe(200);
    for (const slug of [
      "type-a-vs-type-b-citations",
      "medi-cal-assisted-living-waiver-alw",
      "board-and-care-vs-assisted-living-california",
    ]) {
      const [gHtmlRes, gMdRes] = await Promise.all([
        app.request(`http://localhost:3000/guides/${slug}`),
        app.request(`http://localhost:3000/guides/${slug}.md`),
      ]);
      expect(gHtmlRes.status).toBe(200);
      expect(gMdRes.status).toBe(200);
      expect(gMdRes.headers.get("content-type")).toContain("text/markdown");
      const gHtml = await gHtmlRes.text();
      const gLd = extractJsonLd(gHtml);
      expect(gLd[0]!["@type"]).toBe("Article");
      expect(gLd[1]!["@type"]).toBe("FAQPage");
    }
  });

  it("serves RFC 9727 api-catalog, RFC 8288 homepage Link headers, Content-Signal robots.txt, registry-auth, IndexNow key, and city/county/home Markdown mirrors", async () => {
    // 1. RFC 9727 /.well-known/api-catalog
    const catRes = await app.request("http://localhost:3000/.well-known/api-catalog");
    expect(catRes.status).toBe(200);
    expect(catRes.headers.get("content-type")).toContain("application/linkset+json");
    expect(catRes.headers.get("access-control-allow-origin")).toBe("*");
    const cat = (await catRes.json()) as { linkset: Array<{ anchor: string }> };
    expect(cat.linkset.map((e) => e.anchor)).toEqual([
      "http://localhost:3000/api/v1/facilities",
      "http://localhost:3000/mcp",
    ]);

    // 2. Homepage RFC 8288 Link discovery headers + Accept: text/markdown
    const homeRes = await app.request("http://localhost:3000/");
    const linkHeader = homeRes.headers.get("link") ?? "";
    expect(linkHeader).toContain('rel="api-catalog"');
    expect(linkHeader).toContain('rel="service-desc"');
    expect(homeRes.headers.get("vary")).toContain("Accept");

    const homeMdRes = await app.request("http://localhost:3000/", {
      headers: { Accept: "text/markdown" },
    });
    expect(homeMdRes.status).toBe(200);
    expect(homeMdRes.headers.get("content-type")).toContain("text/markdown");
    expect(await homeMdRes.text()).toContain("# California RCFE Catalog");

    // 3. City & County Markdown mirrors (.md + Accept: text/markdown)
    const [cityMdRes, cityNegRes, countyMdRes] = await Promise.all([
      app.request("http://localhost:3000/city/rocklin.md"),
      app.request("http://localhost:3000/city/rocklin", { headers: { Accept: "text/markdown" } }),
      app.request("http://localhost:3000/county/placer.md"),
    ]);
    expect(cityMdRes.status).toBe(200);
    expect(cityMdRes.headers.get("content-type")).toContain("text/markdown");
    expect(await cityMdRes.text()).toContain("# Rocklin, CA");
    expect(cityNegRes.status).toBe(200);
    expect(cityNegRes.headers.get("content-type")).toContain("text/markdown");
    expect(countyMdRes.status).toBe(200);
    expect(await countyMdRes.text()).toContain("# Placer County, CA");

    // 4. Official MCP Registry HTTP verification & IndexNow key file
    const authRes = await app.request("http://localhost:3000/.well-known/mcp-registry-auth");
    expect(authRes.status).toBe(200);
    expect(authRes.headers.get("content-type")).toContain("text/plain");
    expect(await authRes.text()).toBe("v=MCPv1; k=ed25519; p=TEST_PUBLIC_KEY");

    const idxRes = await app.request("http://localhost:3000/testindexnowkey12345.txt");
    expect(idxRes.status).toBe(200);
    expect(await idxRes.text()).toBe("testindexnowkey12345");

    // 5. robots.txt Content-Signal & expanded 2026 AI crawlers
    const robotsText = await (await app.request("http://localhost:3000/robots.txt")).text();
    expect(robotsText).toContain("Content-Signal: search=yes, ai-input=yes, ai-train=yes");
    expect(robotsText).toContain("GPTBot");
    expect(robotsText).toContain("Google-Extended");
    expect(robotsText).toContain("DuckAssistBot");

    // 6. Canonical host 301 redirects (www & legacy subdomain -> apex)
    const prodApp = createWebApp(createFakeWebRepo(), {
      baseUrl: "https://californiaresidentialcarefacility.com",
      mcpRegistryAuth: "v=MCPv1; k=ed25519; p=TEST_PUBLIC_KEY",
    });
    const wwwRedir = await prodApp.request("https://www.californiaresidentialcarefacility.com/city/rocklin?offset=20");
    expect(wwwRedir.status).toBe(301);
    expect(wwwRedir.headers.get("location")).toBe("https://californiaresidentialcarefacility.com/city/rocklin?offset=20");

    const oldSubRedir = await prodApp.request("https://rcfe.seniorshomesafetychecklist.com/facility/312700311");
    expect(oldSubRedir.status).toBe(301);
    expect(oldSubRedir.headers.get("location")).toBe("https://californiaresidentialcarefacility.com/facility/312700311");
  });
});
