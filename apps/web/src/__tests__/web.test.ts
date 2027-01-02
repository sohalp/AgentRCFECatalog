import { buildStatusWarning, resolveFacilityPeerBenchmark } from "@rcfe/db";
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
        {
          county: "PLACER",
          slug: "placer",
          total: 375,
          licensed: 240,
          licensedBeds: 4289,
          alwLicensed: 0,
          zeroTypeALicensed: 168,
        },
        {
          county: "SACRAMENTO",
          slug: "sacramento",
          total: 1121,
          licensed: 700,
          licensedBeds: 10468,
          alwLicensed: 77,
          zeroTypeALicensed: 384,
        },
      ];
    },
    async getStatewideInsights() {
      return {
        totals: {
          licensed: 8667,
          licensedBeds: 212766,
          alwLicensed: 1090,
          zeroTypeALicensed: 4431,
          oneToTwoTypeALicensed: 2167,
          threePlusTypeALicensed: 2069,
          countiesWithLicensed: 49,
          countiesWithAlw: 15,
          totalCitationsRecorded: 60090,
        },
        sizeTiers: [
          {
            key: "small",
            label: "Small Board & Care Homes",
            rangeLabel: "1–6 beds",
            facilities: 6982,
            beds: 41032,
            facilitySharePct: 80.6,
            bedSharePct: 19.3,
          },
          {
            key: "mid",
            label: "Mid-Size Assisted Living",
            rangeLabel: "7–49 beds",
            facilities: 621,
            beds: 13608,
            facilitySharePct: 7.2,
            bedSharePct: 6.4,
          },
          {
            key: "large",
            label: "Large Senior Communities",
            rangeLabel: "50+ beds",
            facilities: 1064,
            beds: 158126,
            facilitySharePct: 12.3,
            bedSharePct: 74.3,
          },
        ],
        topCitations: [
          {
            baseSection: "87465",
            authority: "Title 22 CCR",
            title: "Incidental Medical and Dental Care Services",
            summary: "Medication storage, MAR documentation, and medical follow-up.",
            citationCount: 7200,
            facilitiesCited: 3382,
          },
          {
            baseSection: "87303",
            authority: "Title 22 CCR",
            title: "Maintenance and Operation",
            summary: "Clean, safe, sanitary physical plant and hazard control.",
            citationCount: 6077,
            facilitiesCited: 2909,
          },
        ],
        counties: [
          {
            county: "PLACER",
            slug: "placer",
            total: 375,
            licensed: 240,
            licensedBeds: 4289,
            alwLicensed: 0,
            zeroTypeALicensed: 168,
            smallBoardAndCareLicensed: 200,
          },
          {
            county: "SACRAMENTO",
            slug: "sacramento",
            total: 1121,
            licensed: 700,
            licensedBeds: 10468,
            alwLicensed: 77,
            zeroTypeALicensed: 384,
            smallBoardAndCareLicensed: 600,
          },
        ],
        lastSuccessfulSyncAt: "2026-12-14T14:00:23.000Z",
      };
    },
    async getPeerBenchmarkTable() {
      return {
        byCountyAndCohort: {
          "PLACER:small": {
            scopeLabel: "Placer County · Small Homes (1–6 Beds)",
            scopeType: "county",
            sizeCohort: "small",
            peerCount: 210,
            zeroTypeACount: 147,
            zeroTypeAPct: 70.0,
            medianTypeA: 0,
            p75TypeA: 1,
            avgTypeA: 0.9,
            medianTypeB: 1,
            p75TypeB: 3,
            avgTypeB: 1.8,
            medianSubstantiated: 0,
            p75Substantiated: 1,
            avgSubstantiated: 0.3,
          },
          "MARIPOSA:small": {
            scopeLabel: "Mariposa County · Small Homes (1–6 Beds)",
            scopeType: "county",
            sizeCohort: "small",
            peerCount: 2,
            zeroTypeACount: 2,
            zeroTypeAPct: 100.0,
            medianTypeA: 0,
            p75TypeA: 0,
            avgTypeA: 0,
            medianTypeB: 0,
            p75TypeB: 0,
            avgTypeB: 0,
            medianSubstantiated: 0,
            p75Substantiated: 0,
            avgSubstantiated: 0,
          },
        },
        statewide: {
          small: {
            scopeLabel: "California Statewide · Small Homes (1–6 Beds)",
            scopeType: "statewide",
            sizeCohort: "small",
            peerCount: 6982,
            zeroTypeACount: 3894,
            zeroTypeAPct: 55.8,
            medianTypeA: 0,
            p75TypeA: 2,
            avgTypeA: 1.58,
            medianTypeB: 1,
            p75TypeB: 3,
            avgTypeB: 2.6,
            medianSubstantiated: 0,
            p75Substantiated: 0,
            avgSubstantiated: 0.49,
          },
          large: {
            scopeLabel: "California Statewide · Assisted Living (7+ Beds)",
            scopeType: "statewide",
            sizeCohort: "large",
            peerCount: 1685,
            zeroTypeACount: 537,
            zeroTypeAPct: 31.9,
            medianTypeA: 2,
            p75TypeA: 5,
            avgTypeA: 3.57,
            medianTypeB: 3,
            p75TypeB: 7,
            avgTypeB: 5.33,
            medianSubstantiated: 1,
            p75Substantiated: 4,
            avgSubstantiated: 3.96,
          },
        },
      };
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
    async listGeocodedMapPoints(opts) {
      return all
        .filter((f) => (opts?.scope === "all" ? true : f.license_status === "Licensed" || f.license_status === "Probation"))
        .map((f) => ({
          id: f.cdss_facility_number,
          name: f.name,
          lat: f.location.lat ?? 38.7945,
          lng: f.location.lng ?? -121.2224,
          capacity: f.capacity,
          facilityType: f.facility_type,
          licenseStatus: f.license_status,
          alw: f.accepts_alw_medi_cal,
          typeA: f.compliance_summary_reported.type_a_citations,
          typeB: f.compliance_summary_reported.type_b_citations,
          city: f.location.city,
          county: f.location.county,
          address: f.location.address,
          zip: f.location.zip,
          phone: f.phone,
        }));
    },
    async listNearbyGeocodedPeers(excludeId) {
      return all
        .filter((f) => f.cdss_facility_number !== excludeId)
        .map((f, idx) => ({
          id: f.cdss_facility_number,
          name: f.name,
          lat: (f.location.lat ?? 38.7945) + (idx + 1) * 0.005,
          lng: (f.location.lng ?? -121.2224) + (idx + 1) * 0.004,
          capacity: f.capacity,
          facilityType: f.facility_type,
          licenseStatus: f.license_status,
          alw: f.accepts_alw_medi_cal,
          typeA: f.compliance_summary_reported.type_a_citations,
          typeB: f.compliance_summary_reported.type_b_citations,
          city: f.location.city,
          county: f.location.county,
          address: f.location.address,
          zip: f.location.zip,
          phone: f.phone,
          distanceMiles: Number((0.8 + idx * 0.6).toFixed(2)),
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

    const oldSubRedir = await prodApp.request("https://legacy.example.com/facility/312700311");
    expect(oldSubRedir.status).toBe(301);
    expect(oldSubRedir.headers.get("location")).toBe("https://californiaresidentialcarefacility.com/facility/312700311");
  });

  it("blocks noisy SEO scrapers and duplicate API/query crawling in robots.txt while keeping live AI assistants open", async () => {
    const robotsText = await (await app.request("http://localhost:3000/robots.txt")).text();

    // Noisy non-search scrapers explicitly blocked
    for (const bot of ["MJ12bot", "DataForSeoBot", "AhrefsBot", "SemrushBot", "ElevenlabsCrawler"]) {
      expect(robotsText).toContain(`User-agent: ${bot}\nDisallow: /`);
    }

    // Bulk crawlers can fetch versioned CSS under /assets/ while skipping duplicate /api/v1/ and query-string permutations
    expect(robotsText).toContain("User-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=yes\nAllow: /\nAllow: /assets/\nDisallow: /api/v1/\nDisallow: /*?");
    expect(robotsText).toContain("User-agent: GPTBot\nAllow: /\nAllow: /assets/\nDisallow: /api/v1/\nDisallow: /*?");
    expect(robotsText).toContain("User-agent: ClaudeBot\nAllow: /\nAllow: /assets/\nDisallow: /api/v1/\nDisallow: /*?");
    expect(robotsText).toContain("User-agent: Meta-WebIndexer\nAllow: /\nAllow: /assets/\nDisallow: /api/v1/\nDisallow: /*?");

    // Core XML sitemap stays strictly focused on indexable HTML pages
    const coreSm = await (await app.request("http://localhost:3000/sitemaps/core.xml")).text();
    expect(coreSm).toContain("/insights</loc>");
    expect(coreSm).not.toContain("/openapi.json</loc>");
    expect(coreSm).not.toContain("/.well-known/api-catalog</loc>");

    // Lightweight cached favicon avoids 404 noise
    const favRes = await app.request("http://localhost:3000/favicon.ico");
    expect(favRes.status).toBe(200);
    expect(favRes.headers.get("content-type")).toContain("image/svg+xml");
    expect(favRes.headers.get("cache-control")).toContain("s-maxage=604800");

    // Live user-triggered assistants keep full access
    expect(robotsText).toContain("User-agent: Claude-User\nAllow: /\n");
    expect(robotsText).toContain("User-agent: ChatGPT-User\nAllow: /\n");
    expect(robotsText).toContain("User-agent: OAI-SearchBot\nAllow: /\n");
  });

  it("protects PostHog free tier by dropping SEO scrapers and sampling bulk crawlers while capturing 100% of humans & live AI assistants", async () => {
    const posthog = await import("../analytics/posthog.js");

    expect(posthog.classifyAgentFamily("Mozilla/5.0 (compatible; GoogleOther)")).toBe("google");
    expect(posthog.classifyAgentFamily("Mozilla/5.0 (l9scan/2.0; +https://leakix.net)")).toBe("crawler");
    expect(posthog.classifyTrafficClass("Claude-User")).toBe("ai_assistant");
    expect(posthog.classifyTrafficClass("Mozilla/5.0 (compatible; GPTBot/1.4; +https://openai.com/gptbot)")).toBe("ai_crawler");
    expect(posthog.classifyTrafficClass("Mozilla/5.0 (compatible; meta-webindexer/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))")).toBe("ai_crawler");
    expect(posthog.classifyTrafficClass("RiverBot/1.0 (+https://river.ai/bot)")).toBe("ai_crawler");
    expect(posthog.classifyTrafficClass("Mozilla/5.0 (compatible; KeenableBot/1.0; +https://keenable.ai/bot)")).toBe("ai_crawler");
    expect(posthog.classifyTrafficClass("Mozilla/5.0 (compatible; MJ12bot/v1.4.8)")).toBe("seo_scraper");
    expect(posthog.classifyTrafficClass("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe("search_crawler");
    expect(posthog.classifyTrafficClass("Mozilla/5.0 (compatible; Baiduspider/2.0; +http://www.baidu.com/search/spider.html)")).toBe("search_crawler");
    expect(posthog.classifyTrafficClass("ActionEngineBot/0.1 (automated agent)")).toBe("ai_crawler");
    expect(posthog.classifyTrafficClass("agentwebmap-bot/0.2 (+https://agentwebmap.com)")).toBe("ai_crawler");
    expect(posthog.classifyTrafficClass("agent2tool-verify/1.0")).toBe("mcp_probe");
    expect(posthog.classifyTrafficClass("mcpbeat/0.1", "mcpbeat", "mcp_initialize")).toBe("mcp_probe");
    expect(posthog.classifyTrafficClass("Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/131.0.0.0 Safari/537.36", null, "facility_viewed", null, "html")).toBe("human");
    expect(posthog.classifyTrafficClass("Mozilla/5.0 (Linux; Android 10; K) Chrome/131.0.0.0", null, "facility_viewed", null, "markdown")).toBe("ai_crawler");
    expect(posthog.classifyTrafficClass("Mozilla/5.0 (Linux; Android 10; K) Chrome/131.0.0.0", null, "facility_viewed", null, "api")).toBe("ai_crawler");

    const captured: Array<{ event: string; properties: Record<string, unknown> }> = [];
    const tracker = posthog.createPostHogTracker({
      apiKey: "phc_test_key",
      host: "https://us.i.posthog.com",
      randomFn: () => 0.5, // Above 0.05 ai_crawler and 0.10 mcp_probe sample rates -> drops sampled bots deterministically
      fetchImpl: (async (_url: string | URL | Request, init?: RequestInit) => {
        const parsed = JSON.parse(String(init?.body ?? "{}")) as {
          event: string;
          properties: Record<string, unknown>;
        };
        captured.push(parsed);
        return new Response(JSON.stringify({ status: 1 }), { status: 200 });
      }) as typeof fetch,
    });

    const baseMeta = { ip: "203.0.113.10", country: "US", region: "CA", origin: null };

    // 1. SEO scraper -> always dropped (0%)
    tracker.capture("facility_viewed", { channel: "html" }, { ...baseMeta, userAgent: "Mozilla/5.0 (compatible; MJ12bot/v1.4.8)" });
    // 2. Synthetic MCP probe tool -> always dropped (0%)
    tracker.capture("mcp_tool_called", { tool_name: "__verifymcp_auth_probe_123" }, { ...baseMeta, userAgent: "Go-http-client/2.0" });
    // 3. Bulk AI crawler with random=0.5 (> 0.05) -> dropped by sampling
    tracker.capture("facility_viewed", { channel: "markdown" }, { ...baseMeta, userAgent: "Mozilla/5.0 (compatible; GPTBot/1.4; +https://openai.com/gptbot)" });
    // 4. Live human browser -> captured at 100%
    tracker.capture("facility_viewed", { channel: "html" }, { ...baseMeta, userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/131.0.0.0 Safari/537.36" });
    // 5. Live AI assistant MCP call -> captured at 100%
    tracker.capture("mcp_tool_called", { tool_name: "search_rcfes" }, { ...baseMeta, userAgent: "Claude-User" });
    // 6. Googlebot -> captured at 100%
    tracker.capture("facility_viewed", { channel: "html" }, { ...baseMeta, userAgent: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" });

    await new Promise((r) => setTimeout(r, 20));
    expect(captured).toHaveLength(3);
    expect(captured.map((e) => e.properties["traffic_class"]).sort()).toEqual([
      "ai_assistant",
      "human",
      "search_crawler",
    ]);
    expect(captured.every((e) => e.properties["sample_rate"] === 1)).toBe(true);

    // Verify ai_crawler IS captured with sample_rate=0.05 when randomFn < 0.05
    const sampledCaptured: Array<{ properties: Record<string, unknown> }> = [];
    const sampledTracker = posthog.createPostHogTracker({
      apiKey: "phc_test_key",
      host: "https://us.i.posthog.com",
      randomFn: () => 0.01,
      fetchImpl: (async (_url: string | URL | Request, init?: RequestInit) => {
        sampledCaptured.push(JSON.parse(String(init?.body ?? "{}")));
        return new Response(JSON.stringify({ status: 1 }), { status: 200 });
      }) as typeof fetch,
    });
    sampledTracker.capture("facility_viewed", { channel: "html" }, { ...baseMeta, userAgent: "Mozilla/5.0 (compatible; ClaudeBot/1.0)" });
    await new Promise((r) => setTimeout(r, 20));
    expect(sampledCaptured).toHaveLength(1);
    expect(sampledCaptured[0]!.properties["traffic_class"]).toBe("ai_crawler");
    expect(sampledCaptured[0]!.properties["sample_rate"]).toBe(0.05);
  });

  it("caches public GET routes in edge cache, separates HTML vs Accept: text/markdown, and never caches POST /mcp or /health", async () => {
    const { withEdgeCache, buildEdgeCacheKey, isEdgeCacheableRequest } = await import("../edge-cache.js");

    // Non-cacheable requests
    expect(isEdgeCacheableRequest(new Request("https://californiaresidentialcarefacility.com/mcp", { method: "POST" }))).toBe(false);
    expect(isEdgeCacheableRequest(new Request("https://californiaresidentialcarefacility.com/health"))).toBe(false);
    expect(isEdgeCacheableRequest(new Request("https://californiaresidentialcarefacility.com/facility/312700311"))).toBe(true);

    // Query-param order canonicalization, tracking-param stripping, and case normalization
    const k1 = buildEdgeCacheKey(new Request("https://californiaresidentialcarefacility.com/?zip=95677&city=Rocklin"));
    const k2 = buildEdgeCacheKey(
      new Request(
        "https://californiaresidentialcarefacility.com/?city=%20rocklin%20&zip=95677&utm_source=google&fbclid=abc123&junk=1",
      ),
    );
    expect(k1.url).toBe(k2.url);
    expect(k2.url).not.toContain("utm_source");
    expect(k2.url).not.toContain("fbclid");
    expect(k2.url).not.toContain("junk");

    // Distinct valid params (like offset or ids) still produce distinct cache keys
    const kOffset0 = buildEdgeCacheKey(new Request("https://californiaresidentialcarefacility.com/?city=Rocklin"));
    const kOffset20 = buildEdgeCacheKey(new Request("https://californiaresidentialcarefacility.com/?city=Rocklin&offset=20"));
    expect(kOffset0.url).not.toBe(kOffset20.url);

    // In-memory mock of Cloudflare caches.default
    const store = new Map<string, Response>();
    const mockCache = {
      async match(req: Request) {
        const found = store.get(req.url);
        return found ? found.clone() : undefined;
      },
      async put(req: Request, res: Response) {
        store.set(req.url, res.clone());
      },
    };

    const pending: Promise<unknown>[] = [];
    const waitUntil = (p: Promise<unknown>) => {
      pending.push(p);
    };

    let computeCount = 0;
    const htmlReq1 = new Request("http://localhost:3000/facility/312700311", {
      headers: { Accept: "text/html" },
    });
    const r1 = await withEdgeCache(htmlReq1, mockCache, waitUntil, async () => {
      computeCount += 1;
      return app.request(htmlReq1);
    });
    await Promise.all(pending);
    expect(r1.status).toBe(200);
    expect(r1.headers.get("x-edge-cache")).toBe("MISS");
    expect(r1.headers.get("vary")).toContain("Accept");
    expect(computeCount).toBe(1);

    // Second HTML request hits edge cache (0 compute calls) and preserves Vary: Accept
    const htmlReq2 = new Request("http://localhost:3000/facility/312700311", {
      headers: { Accept: "text/html" },
    });
    const r2 = await withEdgeCache(htmlReq2, mockCache, waitUntil, async () => {
      computeCount += 1;
      return app.request(htmlReq2);
    });
    expect(r2.status).toBe(200);
    expect(r2.headers.get("x-edge-cache")).toBe("HIT");
    expect(r2.headers.get("content-type")).toContain("text/html");
    expect(r2.headers.get("vary")).toContain("Accept");
    expect(computeCount).toBe(1);

    // Accept: text/markdown on same URL gets its own cache entry (no HTML collision)
    const mdReq = new Request("http://localhost:3000/facility/312700311", {
      headers: { Accept: "text/markdown" },
    });
    const r3 = await withEdgeCache(mdReq, mockCache, waitUntil, async () => {
      computeCount += 1;
      return app.request(mdReq);
    });
    await Promise.all(pending);
    expect(r3.status).toBe(200);
    expect(r3.headers.get("x-edge-cache")).toBe("MISS");
    expect(r3.headers.get("content-type")).toContain("text/markdown");
    expect(computeCount).toBe(2);

    // 404 responses are never cached
    const missingReq = new Request("http://localhost:3000/facility/999999999");
    const r404 = await withEdgeCache(missingReq, mockCache, waitUntil, async () => {
      computeCount += 1;
      return app.request(missingReq);
    });
    expect(r404.status).toBe(404);
    expect(r404.headers.get("x-edge-cache")).toBeNull();
  });

  it("renders accessible Data Atlas (/insights), 58-county SVG map, Homes vs. Beds, Top Citations, and Markdown mirror", async () => {
    const app = createWebApp(createFakeWebRepo(), {
      baseUrl: "https://californiaresidentialcarefacility.com",
    });

    const res = await app.request("/insights");
    expect(res.status).toBe(200);
    expect(res.headers.get("vary")).toContain("Accept");
    expect(res.headers.get("link")).toContain("/insights.md");
    const html = await res.text();

    // Exactly 1 H1 + accessible SVG roles
    expect((html.match(/<h1[\s>]/g) ?? []).length).toBe(1);
    expect(html).toContain("California Senior Care Data Atlas");
    expect(html).toContain("The Small Home Paradox");
    expect(html).toContain("Top 10 Most Cited California Title 22 Regulations");
    expect(html).toContain("80.6%");
    expect(html).toContain("74.3%");
    expect(html).toContain("§ 87465");

    // All 58 California counties rendered in the interactive SVG map
    const shapeMatches = html.match(/data-county-shape="true"/g) ?? [];
    expect(shapeMatches.length).toBe(58);
    expect(html).toContain('data-slug="placer"');
    expect(html).toContain('data-slug="sacramento"');
    expect(html).toContain('data-slug="alpine"');
    // Counties with 0 records render as non-broken focusable <g>, counties with records render as <a>
    expect(html).toContain('href="/county/sacramento"');
    expect(html).not.toContain('href="/county/alpine"');

    // Explicit .md mirror & Accept: text/markdown negotiation
    const mdRes = await app.request("/insights.md");
    expect(mdRes.status).toBe(200);
    expect(mdRes.headers.get("content-type")).toContain("text/markdown");
    const md = await mdRes.text();
    expect(md).toContain("# California Senior Care Data Atlas");
    expect(md).toContain("80.6%");
    expect(md).toContain("§ 87465");

    const negRes = await app.request("/insights", { headers: { Accept: "text/markdown" } });
    expect(negRes.status).toBe(200);
    expect(negRes.headers.get("content-type")).toContain("text/markdown");

    // Homepage shows compact Homes vs. Beds chart on unfiltered landing, hides it when searching
    const homeRes = await app.request("/");
    const homeHtml = await homeRes.text();
    expect(homeHtml).toContain("The Small Home Paradox");
    const filteredHomeHtml = await (await app.request("/?city=Rocklin")).text();
    expect(filteredHomeHtml).not.toContain("The Small Home Paradox");

    // Counties page embeds the 58-county map & enriched table columns
    const countiesHtml = await (await app.request("/counties")).text();
    expect((countiesHtml.match(/data-county-shape="true"/g) ?? []).length).toBe(58);
    expect(countiesHtml).toContain("Licensed Beds");
    expect(countiesHtml).toContain("Zero Type A Rate");

    // Regulatory guides embed their matching visuals
    const citeGuideHtml = await (await app.request("/guides/type-a-vs-type-b-citations")).text();
    expect(citeGuideHtml).toContain("Top 10 Most Cited California Title 22 Regulations");
    const alwGuideHtml = await (await app.request("/guides/medi-cal-assisted-living-waiver-alw")).text();
    expect((alwGuideHtml.match(/data-county-shape="true"/g) ?? []).length).toBe(58);
    const sizeGuideHtml = await (await app.request("/guides/board-and-care-vs-assisted-living-california")).text();
    expect(sizeGuideHtml).toContain("The Small Home Paradox");
  });

  it("renders facility Peer Compliance Context benchmark and Inspection & Complaint Timeline SVGs with county-to-statewide fallback", async () => {
    const repo = createFakeWebRepo();
    const app = createWebApp(repo, {
      baseUrl: "https://californiaresidentialcarefacility.com",
    });

    const res = await app.request("/facility/312700311");
    expect(res.status).toBe(200);
    const html = await res.text();

    // Peer Compliance Context uses Placer County small-home cohort (n=210 >= 5)
    expect(html).toContain("Peer Compliance Context");
    expect(html).toContain("Placer County · Small Homes (1–6 Beds)");
    expect(html).toContain("210 licensed peers");
    expect(html).toContain("70% have zero Type A citations");
    expect(html).toContain("Same-County Size Cohort");

    // Chronological Inspection & Complaint Timeline renders markers & recency badge
    expect(html).toContain("CDSS Inspection &amp; Complaint Timeline");
    expect(html).toContain("2026-04-22 — Evaluation / Inspection Visit");
    expect(html).toContain("2025-06-01 — Complaint: 1 substantiated, 0 Type A, 1 Type B");
    expect(html).toContain("Visited 2026-04-22");

    // Verify statewide fallback when county cohort has < 5 peers (Mariposa has n=2)
    const table = await repo.getPeerBenchmarkTable();
    const smallFallback = resolveFacilityPeerBenchmark(table, "MARIPOSA", 6, "RCFE_SMALL_BOARD_AND_CARE");
    expect(smallFallback.scopeType).toBe("statewide");
    expect(smallFallback.peerCount).toBe(6982);

    const largeFallback = resolveFacilityPeerBenchmark(table, "PLACER", 100, "RCFE_ASSISTED_LIVING");
    expect(largeFallback.scopeType).toBe("statewide");
    expect(largeFallback.sizeCohort).toBe("large");
    expect(largeFallback.peerCount).toBe(1685);
  });

  it("renders on-demand NeighborhoodMapPanel on search/city/county pages and shareable /compare visual matrix (+ .md)", async () => {
    const app = createWebApp(createFakeWebRepo(), {
      baseUrl: "https://californiaresidentialcarefacility.com",
    });

    // Neighborhood map panel appears on /, /city/rocklin, and /county/placer with lazy-load toggle (no eager Leaflet script tag)
    for (const url of ["/", "/city/rocklin", "/county/placer"]) {
      const html = await (await app.request(url)).text();
      expect(html).toContain("data-map-toggle");
      expect(html).toContain("data-rcfe-map-data");
      expect(html).toContain("data-compare-toggle");
      expect(html).toContain('id="rcfe-compare-tray"');
      expect(html).not.toContain('<script src="https://unpkg.com/leaflet');
    }

    // /compare with 0 IDs renders builder & curated examples
    const emptyRes = await app.request("/compare");
    expect(emptyRes.status).toBe(200);
    const emptyHtml = await emptyRes.text();
    expect((emptyHtml.match(/<h1[\s>]/g) ?? []).length).toBe(1);
    expect(emptyHtml).toContain("How to Build a Comparison Shortlist");

    // /compare with 3 IDs (incl. 1 Probation + 1 missing ID) renders SVG bars, matrix, alerts, and copy button
    const cmpRes = await app.request("/compare?ids=312700311,347000111,198603445,999999999");
    expect(cmpRes.status).toBe(200);
    expect(cmpRes.headers.get("vary")).toContain("Accept");
    expect(cmpRes.headers.get("link")).toContain("/compare.md");
    const cmpHtml = await cmpRes.text();
    expect(cmpHtml).toContain("Visual Side-by-Side Compliance &amp; Size Comparison");
    expect(cmpHtml).toContain("ABOUTLIFE CARE FACILITY");
    expect(cmpHtml).toContain("SUNRISE ALW HOME");
    expect(cmpHtml).toContain("PROBATION CARE HOME");
    expect(cmpHtml).toContain("999999999");
    expect(cmpHtml).toContain("REGULATORY NOTICE");
    expect(cmpHtml).toContain('id="copy-compare-link"');

    // /compare.md & Accept: text/markdown negotiation
    const mdRes = await app.request("/compare.md?ids=312700311,347000111");
    expect(mdRes.status).toBe(200);
    expect(mdRes.headers.get("content-type")).toContain("text/markdown");
    const md = await mdRes.text();
    expect(md).toContain("# California RCFE Side-by-Side Comparison (2 Facilities)");
    expect(md).toContain("ABOUTLIFE CARE FACILITY");
    expect(md).toContain("SUNRISE ALW HOME");

    const negRes = await app.request("/compare?ids=312700311,347000111", {
      headers: { Accept: "text/markdown" },
    });
    expect(negRes.status).toBe(200);
    expect(negRes.headers.get("content-type")).toContain("text/markdown");
  });

  it("enforces CSP, Permissions-Policy, HSTS on HTTPS, MapLibre/Leaflet SRI hashes, input bounds, and MCP body limits", async () => {
    const app = createWebApp(createFakeWebRepo(), {
      baseUrl: "https://californiaresidentialcarefacility.com",
    });

    const res = await app.request("https://californiaresidentialcarefacility.com/");
    expect(res.status).toBe(200);
    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("https://tiles.openfreemap.org");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).not.toContain("cartocdn.com");
    expect(res.headers.get("permissions-policy")).toBe("camera=(), microphone=(), geolocation=()");
    expect(res.headers.get("strict-transport-security")).toBe("max-age=31536000; includeSubDomains");

    const mapJsRes = await app.request("https://californiaresidentialcarefacility.com/assets/map.js");
    expect(mapJsRes.status).toBe(200);
    const mapJs = await mapJsRes.text();
    expect(mapJs).toContain("https://tiles.openfreemap.org/styles/positron");
    expect(mapJs).toContain("https://tiles.openfreemap.org/styles/liberty");
    expect(mapJs).toContain("sha256-6ZgdNFWrBbxJPxG37BYUjURFM1ci3B9I7/uKvM+Jbbk=");
    expect(mapJs).toContain("sha256-qx5w1Z7EBGW65+cDDaLzzPKBM/1QLmK9WY7vut/XpzI=");
    expect(mapJs).not.toContain("cartocdn.com");

    // Dedicated /map explorer, compact /api/v1/map-points, and /facility/:id location map
    const mapPageRes = await app.request("https://californiaresidentialcarefacility.com/map");
    expect(mapPageRes.status).toBe(200);
    const mapPageHtml = await mapPageRes.text();
    expect(mapPageHtml).toContain('data-rcfe-map="explorer"');
    expect(mapPageHtml).toContain("/assets/map.js?v=1");
    expect(mapPageHtml).toContain("Civic Light");
    expect(mapPageHtml).toContain("Streets &amp; Parks");

    const mapApiRes = await app.request("https://californiaresidentialcarefacility.com/api/v1/map-points");
    expect(mapApiRes.status).toBe(200);
    expect(mapApiRes.headers.get("cache-control")).toContain("s-maxage=43200");
    const mapApiJson = (await mapApiRes.json()) as { count: number; fields: string[]; rows: unknown[][] };
    expect(mapApiJson.count).toBe(3);
    expect(mapApiJson.fields[0]).toBe("id");
    expect(mapApiJson.rows[0]?.[0]).toBe("312700311");

    const facRes = await app.request("https://californiaresidentialcarefacility.com/facility/312700311");
    expect(facRes.status).toBe(200);
    const facHtml = await facRes.text();
    expect(facHtml).toContain('data-rcfe-map="facility"');
    expect(facHtml).toContain("Explore Nearby on Map");
    expect(facHtml).toContain("google.com/maps/search");

    const coreSm = await (await app.request("https://californiaresidentialcarefacility.com/sitemaps/core.xml")).text();
    expect(coreSm).toContain("https://californiaresidentialcarefacility.com/map");

    // Reject oversized search query & offset
    const longQ = await app.request(`https://californiaresidentialcarefacility.com/api/v1/facilities?q=${"a".repeat(121)}`);
    expect(longQ.status).toBe(400);
    const hugeOffset = await app.request("https://californiaresidentialcarefacility.com/api/v1/facilities?offset=999999");
    expect(hugeOffset.status).toBe(400);

    // Reject oversized POST /mcp payload (> 64 KiB)
    const oversizedMcp = await app.request("https://californiaresidentialcarefacility.com/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: { pad: "x".repeat(70000) } }),
    });
    expect(oversizedMcp.status).toBe(413);
  });

  it("serves inbound facility owner claim CTA, noindex SSR claim form, honeypot, rate limits, and PII-free PostHog tracking", async () => {
    const { isEdgeCacheableRequest } = await import("../edge-cache.js");
    expect(
      isEdgeCacheableRequest(new Request("https://californiaresidentialcarefacility.com/facility/312700311/claim")),
    ).toBe(false);

    const savedClaims: unknown[] = [];
    const sentEmails: Array<{ subject: string; text: string; html: string; replyTo?: string }> = [];
    const capturedEvents: Array<{ event: string; props: Record<string, unknown> }> = [];
    let forceRateLimit = false;

    const repo: WebRepository = {
      ...createFakeWebRepo(),
      async createFacilityClaimRequest(input) {
        if (forceRateLimit) return { status: "rate_limited" };
        savedClaims.push(input);
        return { status: "created", id: 42, phoneMatchesCdss: true };
      },
    };

    const app = createWebApp(repo, {
      baseUrl: "https://californiaresidentialcarefacility.com",
      analytics: {
        enabled: true,
        capture(event, properties) {
          capturedEvents.push({ event, props: properties });
        },
      },
      async sendClaimEmail(notification) {
        sentEmails.push(notification);
      },
    });

    // 1. Licensed dossier renders live Founding Operator claim CTA with rel="nofollow"
    const facRes = await app.request("https://californiaresidentialcarefacility.com/facility/312700311");
    expect(facRes.status).toBe(200);
    const facHtml = await facRes.text();
    expect(facHtml).toContain('rel="nofollow" href="/facility/312700311/claim"');
    expect(facHtml).toContain("Claim This Listing &amp; Post Open Beds");
    expect(facHtml).toContain("$0 move-in commission");
    expect(facHtml).not.toContain("Coming Soon");

    // 2. Probation dossier renders factual-updates CTA
    const probRes = await app.request("https://californiaresidentialcarefacility.com/facility/198603445");
    expect(probRes.status).toBe(200);
    const probHtml = await probRes.text();
    expect(probHtml).toContain("Claim Profile for Factual Updates");

    // 3. GET /facility/:id/claim returns noindex, no-store, single h1, and form
    const getRes = await app.request("https://californiaresidentialcarefacility.com/facility/312700311/claim");
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get("cache-control")).toBe("no-store");
    expect(getRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    const getHtml = await getRes.text();
    expect((getHtml.match(/<h1[\s>]/g) ?? []).length).toBe(1);
    expect(getHtml).toContain('<meta name="robots" content="noindex, nofollow"');
    expect(getHtml).toContain('action="/facility/312700311/claim"');

    // 4. Honeypot filled -> silent 200 without saving or firing analytics
    const botRes = await app.request("https://californiaresidentialcarefacility.com/facility/312700311/claim", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        website_url: "https://spam.example.com",
        contact_name: "Bot",
        role: "owner",
        email: "bot@spam.example",
        phone: "9165550100",
        attestation: "yes",
      }).toString(),
    });
    expect(botRes.status).toBe(200);
    expect(savedClaims.length).toBe(0);
    expect(sentEmails.length).toBe(0);
    expect(capturedEvents.filter((e) => e.event === "facility_claim_submitted").length).toBe(0);

    // 5. Validation errors -> 400
    const badRes = await app.request("https://californiaresidentialcarefacility.com/facility/312700311/claim", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        contact_name: "Maria Santos",
        role: "administrator",
        email: "not-an-email",
        phone: "123",
      }).toString(),
    });
    expect(badRes.status).toBe(400);

    // 6. Oversized payload (> 8 KiB) -> 413
    const hugeRes = await app.request("https://californiaresidentialcarefacility.com/facility/312700311/claim", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `notes=${"x".repeat(9000)}`,
    });
    expect(hugeRes.status).toBe(413);

    // 7. Valid submission -> 200 confirmation, hashed IP, PII-free PostHog event
    const okRes = await app.request("https://californiaresidentialcarefacility.com/facility/312700311/claim", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "CF-Connecting-IP": "203.0.113.42",
        "User-Agent": "Mozilla/5.0",
      },
      body: new URLSearchParams({
        contact_name: "Maria Santos",
        role: "administrator",
        email: "maria@aboutlifecare.example",
        phone: "(916) 555-0199",
        open_beds: "2",
        monthly_rate_range: "$5,000-$6,500/mo",
        notes: "Hospice waiver & awake night staff",
        attestation: "yes",
      }).toString(),
    });
    expect(okRes.status).toBe(200);
    const okHtml = await okRes.text();
    expect(okHtml).toContain("Claim request received");
    expect(okHtml).toContain("#42");
    expect(savedClaims.length).toBe(1);
    const saved = savedClaims[0] as Record<string, unknown>;
    expect(saved["cdssFacilityNumber"]).toBe("312700311");
    expect(saved["openBeds"]).toBe(2);
    expect(typeof saved["submitterIpHash"]).toBe("string");
    expect(saved["submitterIpHash"]).not.toContain("203.0.113.42");

    const claimEvent = capturedEvents.find((e) => e.event === "facility_claim_submitted");
    expect(claimEvent).toBeDefined();
    expect(claimEvent?.props["cdss_facility_number"]).toBe("312700311");
    expect(claimEvent?.props["phone_matches_cdss"]).toBe(true);
    expect(claimEvent?.props["email"]).toBeUndefined();
    expect(claimEvent?.props["phone"]).toBeUndefined();
    expect(claimEvent?.props["contact_name"]).toBeUndefined();

    expect(sentEmails.length).toBe(1);
    expect(sentEmails[0]?.subject).toContain("[RCFE Claim #42]");
    expect(sentEmails[0]?.replyTo).toBe("maria@aboutlifecare.example");
    expect(sentEmails[0]?.text).toContain("CDSS Phone Match: YES");
    expect(sentEmails[0]?.html).toContain("Maria Santos");

    // 8. Rate-limited -> 429
    forceRateLimit = true;
    const rlRes = await app.request("https://californiaresidentialcarefacility.com/facility/312700311/claim", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        contact_name: "Maria Santos",
        role: "administrator",
        email: "maria2@aboutlifecare.example",
        phone: "(916) 555-0199",
        attestation: "yes",
      }).toString(),
    });
    expect(rlRes.status).toBe(429);
  });

  it("serves ChatGPT/Claude directory prerequisites (/privacy, /terms, /support, OpenAI challenge, A2A agent card, OG tags, declarative WebMCP, and MCP Apps UI)", async () => {
    const dirApp = createWebApp(createFakeWebRepo(), {
      baseUrl: "https://californiaresidentialcarefacility.com",
      openaiAppsChallenge: "openai-challenge-token-abc123",
    });

    // 1. Public legal & support pages (required by OpenAI & Anthropic app directories)
    for (const [path, heading] of [
      ["/privacy", "Privacy Policy"],
      ["/terms", "Terms of Use"],
      ["/support", "Support"],
    ] as const) {
      const res = await dirApp.request(`https://californiaresidentialcarefacility.com${path}`);
      expect(res.status).toBe(200);
      const html = await res.text();
      expect((html.match(/<h1[\s>]/g) ?? []).length).toBe(1);
      expect(html).toContain(heading);
      expect(html).toContain('<meta property="og:title"');
      expect(html).toContain('<meta name="twitter:card" content="summary"');
    }

    // 2. Core sitemap & homepage footer link to /privacy, /terms, /support + declarative WebMCP form
    const [coreSm, homeHtml] = await Promise.all([
      (await dirApp.request("https://californiaresidentialcarefacility.com/sitemaps/core.xml")).text(),
      (await dirApp.request("https://californiaresidentialcarefacility.com/")).text(),
    ]);
    expect(coreSm).toContain("/privacy</loc>");
    expect(coreSm).toContain("/terms</loc>");
    expect(coreSm).toContain("/support</loc>");
    expect(homeHtml).toContain('href="/privacy"');
    expect(homeHtml).toContain('href="/terms"');
    expect(homeHtml).toContain('href="/support"');
    expect(homeHtml).toContain('toolname="search_california_rcfes"');

    // 3. OpenAI Apps domain verification challenge
    const chalRes = await dirApp.request(
      "https://californiaresidentialcarefacility.com/.well-known/openai-apps-challenge",
    );
    expect(chalRes.status).toBe(200);
    expect(chalRes.headers.get("content-type")).toContain("text/plain");
    expect(await chalRes.text()).toBe("openai-challenge-token-abc123");

    // 4. A2A Agent Card at both /.well-known/agent-card.json and /.well-known/agent.json
    for (const a2aPath of ["/.well-known/agent-card.json", "/.well-known/agent.json"]) {
      const a2aRes = await dirApp.request(`https://californiaresidentialcarefacility.com${a2aPath}`);
      expect(a2aRes.status).toBe(200);
      expect(a2aRes.headers.get("access-control-allow-origin")).toBe("*");
      const card = (await a2aRes.json()) as {
        name: string;
        version: string;
        url: string;
        skills: Array<{ id: string }>;
        links: { mcpEndpoint: string; privacyPolicy: string };
      };
      expect(card.name).toBe("California RCFE Catalog");
      expect(card.version).toBe("0.6.0");
      expect(card.url).toBe("https://californiaresidentialcarefacility.com/mcp");
      expect(card.skills.map((s) => s.id)).toEqual([
        "search_rcfes",
        "get_facility_profile",
        "compare_rcfes",
        "get_california_rcfe_stats",
        "query_regulatory_changes",
        "analyze_operator_portfolio",
        "analyze_county_market",
      ]);
      expect(card.links.mcpEndpoint).toBe("https://californiaresidentialcarefacility.com/mcp");
      expect(card.links.privacyPolicy).toBe("https://californiaresidentialcarefacility.com/privacy");
    }

    // 5. MCP Server Card exposes privacy/terms/support/agentCard/mcpAppsUi
    const mcpCardRes = await dirApp.request(
      "https://californiaresidentialcarefacility.com/.well-known/mcp/server-card.json",
    );
    const mcpCard = (await mcpCardRes.json()) as {
      version: string;
      _meta: Record<string, Record<string, unknown>>;
    };
    const discovery = mcpCard._meta["com.californiaresidentialcarefacility/discovery"]!;
    expect(mcpCard.version).toBe("0.6.0");
    expect(discovery["agentCard"]).toBe("https://californiaresidentialcarefacility.com/.well-known/agent-card.json");
    expect(discovery["privacyPolicyUrl"]).toBe("https://californiaresidentialcarefacility.com/privacy");
    expect(discovery["termsOfServiceUrl"]).toBe("https://californiaresidentialcarefacility.com/terms");
    expect(discovery["supportUrl"]).toBe("https://californiaresidentialcarefacility.com/support");
    expect(discovery["mcpAppsUi"]).toBe(true);

    // 6. Live POST /mcp advertises MCP Apps UI resource and serves ui://rcfe/catalog-app.html
    const uiRes = await dirApp.request("https://californiaresidentialcarefacility.com/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "resources/read",
        params: { uri: "ui://rcfe/catalog-app.html" },
      }),
    });
    expect(uiRes.status).toBe(200);
    const uiBody = await uiRes.text();
    expect(uiBody).toContain("text/html;profile=mcp-app");
    expect(uiBody).toContain("California RCFE Catalog");
  });

  it("renders Tier 1 compliance signals/operator portfolios and Tier 2 HCAI hospitals/Census demographics safely across HTML, Markdown, REST, and MCP", async () => {
    const { computeComplianceSignals, computeRepeatCitations } = await import("@rcfe/db/queries");

    // 1. Deterministic repeat-citation and compliance signal unit checks
    const repeats = computeRepeatCitations([
      { rawCode: "87465(a)(1)", baseSection: "87465", pocDate: "2024-03-01" },
      { rawCode: "87465(h)", baseSection: "87465", pocDate: "2025-02-15" },
      { rawCode: "87303(a)", baseSection: "87303", pocDate: "2025-01-10" },
    ]);
    expect(repeats).toHaveLength(1);
    expect(repeats[0]!.baseSection).toBe("87465");
    expect(repeats[0]!.count).toBe(2);
    expect(repeats[0]!.latestPocDate).toBe("2025-02-15");

    const sig = computeComplianceSignals({
      totalAllegations: 8,
      substantiatedAllegations: 2,
      lastVisitDate: "2025-06-01",
      administratorChanges12m: 1,
      referenceDate: new Date("2026-01-01T00:00:00Z"),
    });
    expect(sig.complaintSubstantiationRatePct).toBe(25);
    expect(sig.inspectionFreshness).toBe("recent");
    expect(sig.administratorChanges12m).toBe(1);

    // 2. Enriched Web + Markdown + REST + MCP parity with XSS payload escaping check
    const baseRepo = createFakeWebRepo();
    const enrichedRepo: WebRepository = {
      ...baseRepo,
      async getDetailedFacilityProfile(id) {
        const base = await baseRepo.getDetailedFacilityProfile(id);
        if (!base) return null;
        return {
          ...base,
          complianceSignals: sig,
          repeatCitations: repeats,
          operatorPortfolio: {
            licensee: "SIERRA CARE <script>alert(1)</script> LLC",
            totalFacilities: 3,
            licensedFacilities: 2,
            probationFacilities: 1,
            closedFacilities: 0,
            totalLicensedBeds: 18,
            totalTypeACitations: 4,
            totalTypeBCitations: 6,
            sisterFacilities: [
              {
                cdssFacilityNumber: "312700312",
                name: "SIERRA SISTER HOME",
                city: "ROSEVILLE",
                county: "PLACER",
                licenseStatus: "Probation",
                capacity: 6,
                typeACitations: 3,
                typeBCitations: 2,
              },
            ],
          },
          nearestHospitals: [
            {
              oshpdId: "106311000",
              facilityName: "SUTTER ROSEVILLE <img src=x onerror=alert(1)>",
              erServiceLevel: "Emergency - Basic",
              hasEmergencyDept: true,
              totalBeds: 382,
              city: "ROSEVILLE",
              county: "PLACER",
              distanceMiles: 2.4,
            },
          ],
        };
      },
      async getCountyCatalogSummary(county) {
        const base = await baseRepo.getCountyCatalogSummary(county);
        return {
          ...base,
          totals: { ...base.totals, licensedBeds: 2400 },
          demographics: {
            county: county?.toUpperCase() ?? "CALIFORNIA",
            countyFips: "06061",
            popVintageYear: 2025,
            incomeVintageYear: 2024,
            totalPopulation: 420000,
            pop65Plus: 90000,
            pop75Plus: 38000,
            pop85Plus: 10500,
            medianAge: 43.2,
            medianHouseholdIncome: 112500,
            bedsPer1kSeniors75Plus: 63.2,
            senior75PlusSharePct: 9.0,
          },
        };
      },
    };

    const enrichedApp = createWebApp(enrichedRepo, {
      baseUrl: "https://californiaresidentialcarefacility.com",
    });

    // HTML escapes XSS payloads while rendering all new cards
    const htmlRes = await enrichedApp.request("https://californiaresidentialcarefacility.com/facility/312700311");
    expect(htmlRes.status).toBe(200);
    const html = await htmlRes.text();
    expect(html).toContain("Compliance &amp; Inspection Signals");
    expect(html).toContain("Repeat Title 22 Citations (1)");
    expect(html).toContain("Operator Portfolio");
    expect(html).toContain("Nearest Acute-Care Hospitals &amp; ERs");
    expect(html).toContain("2.4 mi");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).not.toContain("<img src=x onerror=alert(1)>");

    // Markdown mirror includes enrichments
    const mdRes = await enrichedApp.request("https://californiaresidentialcarefacility.com/facility/312700311.md");
    expect(mdRes.status).toBe(200);
    const md = await mdRes.text();
    expect(md).toContain("### Repeat Citations (Cited 2+ Times)");
    expect(md).toContain("### Operator Portfolio");
    expect(md).toContain("### Nearest Acute-Care Hospitals & ERs (CA HCAI)");

    // REST API exposes structured enrichment fields
    const apiRes = await enrichedApp.request("https://californiaresidentialcarefacility.com/api/v1/facilities/312700311");
    const apiJson = (await apiRes.json()) as {
      compliance_signals: { complaintSubstantiationRatePct: number };
      repeat_citations: Array<{ baseSection: string }>;
      operator_portfolio: { totalFacilities: number };
      nearest_hospitals: Array<{ distanceMiles: number }>;
    };
    expect(apiJson.compliance_signals.complaintSubstantiationRatePct).toBe(25);
    expect(apiJson.repeat_citations[0]!.baseSection).toBe("87465");
    expect(apiJson.operator_portfolio.totalFacilities).toBe(3);
    expect(apiJson.nearest_hospitals[0]!.distanceMiles).toBe(2.4);

    // County detail page + stats API expose Census senior demographics & Beds / 1k 75+
    const countyRes = await enrichedApp.request("https://californiaresidentialcarefacility.com/county/placer");
    const countyHtml = await countyRes.text();
    expect(countyHtml).toContain("Senior Population &amp; Bed Supply Context");
    expect(countyHtml).toContain("63.2");
    expect(countyHtml).toContain("$112,500");

    const statsRes = await enrichedApp.request("https://californiaresidentialcarefacility.com/api/v1/stats?county=Placer");
    const statsJson = (await statsRes.json()) as {
      demographics: { pop_75_plus: number; beds_per_1k_seniors_75_plus: number; median_household_income: number };
    };
    expect(statsJson.demographics.pop_75_plus).toBe(38000);
    expect(statsJson.demographics.beds_per_1k_seniors_75_plus).toBe(63.2);
    expect(statsJson.demographics.median_household_income).toBe(112500);

    // Insights page includes 5th choropleth map lens ("supply")
    const insightsRes = await enrichedApp.request("https://californiaresidentialcarefacility.com/insights");
    const insightsHtml = await insightsRes.text();
    expect(insightsHtml).toContain('data-map-lens="supply"');

    // Home page exposes CDSS clinical clearance filter checkboxes
    const homeRes = await enrichedApp.request("https://californiaresidentialcarefacility.com/");
    const homeHtml = await homeRes.text();
    expect(homeHtml).toContain('name="dementia_only"');
    expect(homeHtml).toContain('name="hospice_only"');
    expect(homeHtml).toContain('name="non_ambulatory_only"');
  });

  it("serves live /sources provenance ledger (HTML, Markdown, JSON), inline facility verify drawer, CDSS district office, and discrepancy links", async () => {
    const baseRepo = createFakeWebRepo();
    const sourcesRepo: WebRepository = {
      ...baseRepo,
      async getDetailedFacilityProfile(id) {
        const profile = await baseRepo.getDetailedFacilityProfile(id);
        if (!profile) return null;
        return {
          ...profile,
          facility: {
            ...profile.facility,
            clinical_clearances: {
              dementia_care_cleared: true,
              delayed_egress_approved: true,
              hospice_waiver_approved: true,
              hospice_waiver_capacity: 15,
              non_ambulatory_capacity: 100,
              bedridden_capacity: 10,
              client_served_codes: ["983 - RCFE / DEMENTIA"],
              cdss_clearance_comments: "DEMENTIA CARE APPROVED. HOSPICE WAIVER FOR 15.",
              district_office_name: "SACRAMENTO NORTH ASC",
              district_office_phone: "(916) 263-4700",
              verified_at: "2026-12-30T14:39:24.000Z",
            },
          },
        };
      },
      async getDataSourcesLedger() {
        return {
          generatedAt: "2026-12-30T15:00:00.000Z",
          coverage: {
            totalFacilities: 13391,
            licensedFacilities: 8668,
            clinicalVerifiedFacilities: 930,
            alwLicensedFacilities: 985,
            geocodedFacilities: 13100,
            acuteHospitals: 455,
            countiesDemographics: 58,
          },
          feeds: [
            {
              jobType: "cdss_csv",
              agency: "California Department of Social Services (CDSS CCLD)",
              datasetName: "RCFE Facility Roster CSV",
              officialPortalUrl: "https://www.ccld.dss.ca.gov/carefacilitysearch/",
              cadence: "Daily automated sync",
              scopeNote: "Official licensing and citations.",
              lastSucceededAt: "2026-12-30T14:00:15.000Z",
              sourceFilename: "ResidentialElderCareFacility12272026.csv",
              sourceSha256: "570500f5d4bf574e1234567890abcdef",
              recordsRead: 13391,
            },
            {
              jobType: "hcai_hospitals",
              agency: "California Dept. of Health Care Access & Information (HCAI / CHHS Open Data)",
              datasetName: "Licensed Healthcare Facility Listing",
              officialPortalUrl: "https://data.chhs.ca.gov/dataset/licensed-healthcare-facility-listing",
              cadence: "Monthly automated refresh",
              scopeNote: "Active CA General Acute Care Hospitals.",
              lastSucceededAt: "2026-12-30T14:16:13.000Z",
              sourceFilename: null,
              sourceSha256: "ee67fba0af98783e1234567890abcdef",
              recordsRead: 10875,
            },
          ],
        };
      },
    };

    const srcApp = createWebApp(sourcesRepo, {
      baseUrl: "https://californiaresidentialcarefacility.com",
    });

    const [htmlRes, mdRes, negMdRes, jsonRes, facRes, facMdRes, sitemapRes] = await Promise.all([
      srcApp.request("https://californiaresidentialcarefacility.com/sources"),
      srcApp.request("https://californiaresidentialcarefacility.com/sources.md"),
      srcApp.request("https://californiaresidentialcarefacility.com/sources", {
        headers: { Accept: "text/markdown" },
      }),
      srcApp.request("https://californiaresidentialcarefacility.com/api/v1/sources"),
      srcApp.request("https://californiaresidentialcarefacility.com/facility/312700311"),
      srcApp.request("https://californiaresidentialcarefacility.com/facility/312700311.md"),
      srcApp.request("https://californiaresidentialcarefacility.com/sitemaps/core.xml"),
    ]);

    expect(htmlRes.status).toBe(200);
    const html = await htmlRes.text();
    expect(html).toContain("Data Sources, Provenance &amp; Methodology");
    expect(html).toContain("sha256:570500f5d4bf");
    expect(html).toContain("ResidentialElderCareFacility12272026.csv");
    expect(html).toContain("Spot a Discrepancy or Question a Record?");
    expect(html).not.toContain("X-Amz-Signature");

    expect(mdRes.status).toBe(200);
    expect(mdRes.headers.get("content-type")).toContain("text/markdown");
    const md = await mdRes.text();
    expect(md).toContain("## Official Government Sync Ledger");
    expect(md).toContain("sha256:570500f5d4bf");

    expect(negMdRes.status).toBe(200);
    expect(negMdRes.headers.get("content-type")).toContain("text/markdown");

    expect(jsonRes.status).toBe(200);
    expect(jsonRes.headers.get("access-control-allow-origin")).toBe("*");
    const json = (await jsonRes.json()) as {
      coverage: { acute_hospitals: number; clinical_verified_facilities: number };
      feeds: Array<{ job_type: string; source_sha256: string | null }>;
    };
    expect(json.coverage.acute_hospitals).toBe(455);
    expect(json.coverage.clinical_verified_facilities).toBe(930);
    expect(json.feeds[0]!.source_sha256).toBe("570500f5d4bf574e1234567890abcdef");

    const facHtml = await facRes.text();
    expect(facHtml).toContain("Verify this record &amp; official government sources");
    expect(facHtml).toContain("https://www.ccld.dss.ca.gov/transparencyapi/api/FacilityDetail/312700311");
    expect(facHtml).toContain("SACRAMENTO NORTH ASC");
    expect(facHtml).toContain("(916) 263-4700");
    expect(facHtml).toContain("Question a fact or spot an error?");
    expect(facHtml).toContain('href="/sources"');

    const facMd = await facMdRes.text();
    expect(facMd).toContain("CDSS District Office:** SACRAMENTO NORTH ASC ((916) 263-4700)");
    expect(facMd).toContain("https://californiaresidentialcarefacility.com/sources");

    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("https://californiaresidentialcarefacility.com/sources</loc>");
    expect(sitemapXml).toContain("https://californiaresidentialcarefacility.com/changes</loc>");

    // Live Regulatory & Enforcement Activity Feed (/changes, /changes.md, /api/v1/changes)
    const changesRepo: WebRepository = {
      ...sourcesRepo,
      async getRecentFacilityChanges(opts) {
        return {
          days: opts?.days ?? 30,
          county: opts?.county ? opts.county.toUpperCase() : null,
          eventFilter: opts?.eventFilter ?? "all",
          totals: {
            totalEvents: 4,
            statusChanged: 1,
            citationsChanged: 2,
            typeAIncreases: 1,
            administratorChanged: 1,
            capacityChanged: 0,
            alwChanged: 0,
            facilityAdded: 0,
            clinicalClearanceChanged: 0,
          },
          events: [
            {
              id: 2996,
              cdssFacilityNumber: "342702896",
              facilityName: "LEGACY OAKS OF SACRAMENTO",
              city: "Sacramento",
              county: "SACRAMENTO",
              licenseStatus: "Licensed",
              capacity: 112,
              eventType: "citations_changed",
              fieldName: "citations",
              oldValue: "A:47,B:32",
              newValue: "A:49,B:32",
              typeADelta: 2,
              typeBDelta: 0,
              detectedAt: "2026-12-28T13:11:42.822Z",
            },
          ],
        };
      },
    };
    const changesApp = createWebApp(changesRepo, {
      baseUrl: "https://californiaresidentialcarefacility.com",
    });
    const [chHtmlRes, chMdRes, chApiRes] = await Promise.all([
      changesApp.request("https://californiaresidentialcarefacility.com/changes?county=Sacramento&event=type_a_increase"),
      changesApp.request("https://californiaresidentialcarefacility.com/changes.md"),
      changesApp.request("https://californiaresidentialcarefacility.com/api/v1/changes?days=7"),
    ]);
    expect(chHtmlRes.status).toBe(200);
    const chHtml = await chHtmlRes.text();
    expect(chHtml).toContain("California RCFE Licensing &amp; Enforcement Activity");
    expect(chHtml).toContain("+2 Type A Citations");
    expect(chHtml).toContain("LEGACY OAKS OF SACRAMENTO");

    expect(chMdRes.status).toBe(200);
    expect(chMdRes.headers.get("content-type")).toContain("text/markdown");
    expect(await chMdRes.text()).toContain("[+2 Type A]");

    expect(chApiRes.status).toBe(200);
    expect(chApiRes.headers.get("access-control-allow-origin")).toBe("*");
    const chJson = (await chApiRes.json()) as {
      days: number;
      totals: { type_a_increases: number };
      events: Array<{ type_a_delta: number }>;
    };
    expect(chJson.days).toBe(7);
    expect(chJson.totals.type_a_increases).toBe(1);
    expect(chJson.events[0]!.type_a_delta).toBe(2);
    expect(chHtml).toContain('href="/pro-access?source=changes"');
  });

  it("handles /pro-access B2B waitlist funnel, enriched B2B MCP telemetry, and PostHog workspaceId routing", async () => {
    const { createPostHogTracker } = await import("../analytics/posthog.js");
    const { isEdgeCacheableRequest } = await import("../edge-cache.js");

    // /pro-access must never be edge-cached
    expect(
      isEdgeCacheableRequest(new Request("https://californiaresidentialcarefacility.com/pro-access?source=mcp")),
    ).toBe(false);

    // PostHog distinct_id uses ws_<workspaceId> when authenticated workspaceId is provided
    const sentPayloads: Array<{ distinct_id: string; event: string; properties: Record<string, unknown> }> = [];
    const tracker = createPostHogTracker({
      apiKey: "phc_test_key",
      fetchImpl: (async (_url, init) => {
        sentPayloads.push(JSON.parse(String(init?.body)));
        return new Response("ok", { status: 200 });
      }) as typeof fetch,
    });
    const pending: Promise<unknown>[] = [];
    tracker.capture(
      "mcp_tool_called",
      { tool_name: "query_regulatory_changes", tool_category: "b2b_intelligence" },
      {
        userAgent: "Claude-User/1.0",
        ip: "203.0.113.9",
        country: "US",
        region: "CA",
        origin: null,
        workspaceId: "pilot_01",
      },
      (p) => pending.push(p),
    );
    await Promise.all(pending);
    expect(sentPayloads).toHaveLength(1);
    expect(sentPayloads[0]!.distinct_id).toBe("ws_pilot_01");

    // Wire mock repo with B2B queries + Pro access capture + email alert
    const capturedEvents: Array<{ event: string; properties: Record<string, unknown> }> = [];
    const sentEmails: Array<{ subject: string; replyTo?: string }> = [];
    let submitCount = 0;

    const proRepo: WebRepository = {
      ...createFakeWebRepo(),
      async getRecentFacilityChanges(opts = {}) {
        const events = Array.from({ length: 9 }, (_, i) => ({
          id: 500 + i,
          cdssFacilityNumber: `3127003${String(10 + i)}`,
          facilityName: `PILOT HOME ${i + 1}`,
          city: "ROCKLIN",
          county: "PLACER",
          licenseStatus: "Licensed",
          capacity: 6,
          eventType: "status_changed",
          fieldName: "license_status",
          oldValue: "Pending",
          newValue: "Licensed",
          typeADelta: null,
          typeBDelta: null,
          detectedAt: "2026-12-30T13:00:00.000Z",
        }));
        return {
          days: opts.days ?? 14,
          county: "PLACER",
          eventFilter: opts.eventFilter ?? "all",
          transitionFocus: opts.transitionFocus ?? "newly_licensed",
          totalMatchingFiltered: events.length,
          totals: {
            totalEvents: 9,
            statusChanged: 9,
            citationsChanged: 0,
            typeAIncreases: 0,
            administratorChanged: 0,
            capacityChanged: 0,
            alwChanged: 0,
            facilityAdded: 0,
            clinicalClearanceChanged: 0,
          },
          events: events.slice(0, opts.limit ?? 5),
        };
      },
      async createProAccessRequest(input) {
        submitCount++;
        if (input.email === "dup@firm.com") return { status: "duplicate", id: 77 };
        if (input.email === "limit@firm.com") return { status: "rate_limited" };
        return { status: "created", id: 100 + submitCount };
      },
    };

    const app = createWebApp(proRepo, {
      baseUrl: "https://californiaresidentialcarefacility.com",
      analytics: {
        enabled: true,
        capture(event, properties) {
          capturedEvents.push({ event, properties });
        },
      },
      sendClaimEmail: async (n) => {
        sentEmails.push({ subject: n.subject, replyTo: n.replyTo });
      },
    });

    // 1. POST /mcp B2B tool captures enriched truncation telemetry
    const mcpRes = await app.request("https://californiaresidentialcarefacility.com/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "User-Agent": "Claude-User/1.0",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "query_regulatory_changes",
          arguments: { county: "Placer", transition_focus: "newly_licensed", days: 30, limit: 25 },
        },
      }),
    });
    expect(mcpRes.status).toBe(200);
    const mcpBody = await mcpRes.text();
    expect(mcpBody).toContain("query_regulatory_changes");
    expect(mcpBody).toContain("/pro-access?source=mcp&tool=query_regulatory_changes");
    const mcpEv = capturedEvents.find((e) => e.event === "mcp_tool_called");
    expect(mcpEv).toBeDefined();
    expect(mcpEv?.properties).toMatchObject({
      tool_name: "query_regulatory_changes",
      tool_category: "b2b_intelligence",
      access_tier: "free_preview",
      total_matching: 9,
      returned_count: 5,
      truncated_by_preview: true,
      unreturned_rows_count: 4,
      b2b_intent_filter: "newly_licensed",
      is_error: false,
    });

    // 2. GET /pro-access renders noindex/no-store form and captures page view attribution
    const getRes = await app.request(
      "https://californiaresidentialcarefacility.com/pro-access?source=mcp&tool=query_regulatory_changes",
    );
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get("cache-control")).toBe("no-store");
    expect(getRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    const getHtml = await getRes.text();
    expect(getHtml).toContain("Request Early Pro Workspace Access");
    expect(getHtml).toContain("query_regulatory_changes");
    expect(capturedEvents.find((e) => e.event === "pro_access_page_viewed")?.properties).toMatchObject({
      source: "mcp",
      source_tool: "query_regulatory_changes",
    });

    // 3. POST /pro-access honeypot silently succeeds without DB write or email
    const hpRes = await app.request("https://californiaresidentialcarefacility.com/pro-access", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        website_url: "https://spam.example",
        contact_name: "Bot",
        email: "bot@spam.example",
        role: "vendor",
        preferred_channel: "mcp",
        wtp_band: "49_149",
      }).toString(),
    });
    expect(hpRes.status).toBe(200);
    expect(submitCount).toBe(0);
    expect(sentEmails).toHaveLength(0);

    // 4. POST /pro-access valid submission persists, fires PII-free PostHog event, and sends email
    const okRes = await app.request("https://californiaresidentialcarefacility.com/pro-access", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        contact_name: "Jordan Patel",
        email: "jordan@elderlaw.example",
        organization: "Pacific Elder Law LLP",
        role: "elder_law",
        preferred_channel: "mcp",
        wtp_band: "49_149",
        source: "mcp",
        source_tool: "query_regulatory_changes",
        use_case_notes: "Weekly Placer & Sacramento newly licensed alerts.",
      }).toString(),
    });
    expect(okRes.status).toBe(200);
    const okHtml = await okRes.text();
    expect(okHtml).toContain("Pro early-access request received");
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0]!.replyTo).toBe("jordan@elderlaw.example");
    const reqEv = capturedEvents.find((e) => e.event === "pro_access_requested");
    expect(reqEv?.properties).toMatchObject({
      role: "elder_law",
      preferred_channel: "mcp",
      wtp_band: "49_149",
      source: "mcp",
      source_tool: "query_regulatory_changes",
      has_notes: true,
    });
    expect(reqEv?.properties["email"]).toBeUndefined();
    expect(reqEv?.properties["contact_name"]).toBeUndefined();

    // 5. Validation error (400) and rate-limited (429)
    const badRes = await app.request("https://californiaresidentialcarefacility.com/pro-access", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ contact_name: "A", email: "not-an-email" }).toString(),
    });
    expect(badRes.status).toBe(400);

    const rlRes = await app.request("https://californiaresidentialcarefacility.com/pro-access", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        contact_name: "Jordan Patel",
        email: "limit@firm.com",
        role: "vendor",
        preferred_channel: "mcp",
        wtp_band: "49_149",
      }).toString(),
    });
    expect(rlRes.status).toBe(429);
  });
});
