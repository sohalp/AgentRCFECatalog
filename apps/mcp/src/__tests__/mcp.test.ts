import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { buildStatusWarning } from "@rcfe/db";
import { serializeCanonicalFacility, type CanonicalFacility } from "@rcfe/shared";
import { afterEach, describe, expect, it } from "vitest";
import type { RcfeRepository } from "../repository.js";
import { createRcfeMcpServer } from "../server.js";

function makeFixtureFacility(overrides: {
  id: string;
  name: string;
  licenseStatus?: "Licensed" | "Probation" | "Closed";
  acceptsAlw?: boolean;
  capacity?: number;
  typeA?: number;
  typeB?: number;
}): CanonicalFacility {
  return serializeCanonicalFacility(
    {
      cdssFacilityNumber: overrides.id,
      name: overrides.name,
      licenseStatus: overrides.licenseStatus ?? "Licensed",
      licenseFirstDate: "2018-05-15",
      closedDate: overrides.licenseStatus === "Closed" ? "2025-11-01" : null,
      facilityType: (overrides.capacity ?? 6) <= 6 ? "RCFE_SMALL_BOARD_AND_CARE" : "RCFE_ASSISTED_LIVING",
      capacity: overrides.capacity ?? 6,
      acceptsAlwMediCal: overrides.acceptsAlw ?? false,
      licensee: `${overrides.name} LLC`,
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
      inspectTypeA: overrides.typeA ?? 0,
      inspectTypeB: overrides.typeB ?? 1,
      otherTypeA: 0,
      otherTypeB: 0,
      complaintTypeA: 0,
      complaintTypeB: 0,
      substantiatedAllegations: 0,
      inconclusiveAllegations: 0,
      unsubstantiatedAllegations: 0,
      lastVerifiedAt: "2026-12-07T04:26:16.261Z",
    },
    [{ rawCode: "87224(a)", pocDate: "2025-07-04" }],
    [],
  );
}

function createFakeRepo(): RcfeRepository {
  const f1 = makeFixtureFacility({ id: "312700311", name: "ABOUTLIFE CARE FACILITY" });
  const f2 = makeFixtureFacility({
    id: "347000111",
    name: "SUNRISE ALW HOME",
    acceptsAlw: true,
    typeB: 0,
  });
  const f3 = makeFixtureFacility({
    id: "317009999",
    name: "OLD CLOSED CARE HOME",
    licenseStatus: "Closed",
  });

  const all = [f1, f2, f3];
  const byId = new Map(all.map((f) => [f.cdss_facility_number, f]));

  return {
    async searchFacilitiesPage(filter) {
      let filtered = all.filter((f) => {
        if (filter.licenseStatus && filter.licenseStatus !== "ALL" && f.license_status !== filter.licenseStatus) {
          return false;
        }
        if (filter.alwOnly && !f.accepts_alw_medi_cal) return false;
        if (filter.zeroTypeA && f.compliance_summary_reported.type_a_citations > 0) return false;
        return true;
      });
      return {
        totalMatching: filtered.length,
        limit: filter.limit ?? 10,
        offset: filter.offset ?? 0,
        searchCenter: filter.radiusMiles
          ? { lat: 38.7907, lng: -121.2358, resolvedFrom: "city_centroid", label: "Rocklin, CA" }
          : null,
        hits: filtered.map((facility, idx) => ({
          distanceMiles: filter.radiusMiles ? Number((0.5 + idx * 0.4).toFixed(2)) : null,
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
        recentComplaints: [],
      };
    },
    async compareFacilities(ids) {
      const facilities: CanonicalFacility[] = [];
      const missingIds: string[] = [];
      for (const id of ids) {
        const found = byId.get(id);
        if (found) facilities.push(found);
        else missingIds.push(id);
      }
      return { requestedIds: [...ids], missingIds, facilities };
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
  };
}

function getFirstTextContent(result: Record<string, unknown>): string {
  const list = result["content"] as Array<{ type: string; text?: string }> | undefined;
  const first = list?.[0];
  if (!first || first.type !== "text" || typeof first.text !== "string") {
    throw new Error("Expected text content in MCP tool result");
  }
  return first.text;
}

describe("@rcfe/mcp protocol integration", () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      await cleanups.pop()!();
    }
  });

  async function connectPair() {
    const server = createRcfeMcpServer(createFakeRepo());
    const client = new Client({ name: "test-client", version: "0.1.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
    cleanups.push(async () => {
      await client.close();
      await server.close();
    });
    return { client, server };
  }

  it("advertises all 4 read-only tools and handles search_rcfes queries and validation", async () => {
    const { client } = await connectPair();
    const tools = await client.listTools();
    const names = tools.tools.map((t) => t.name).sort();
    expect(names).toEqual([
      "compare_rcfes",
      "get_california_rcfe_stats",
      "get_facility_profile",
      "search_rcfes",
    ]);
    for (const tool of tools.tools) {
      expect(tool.title).toBeTruthy();
      expect(tool.annotations?.readOnlyHint).toBe(true);
      expect(tool.annotations?.destructiveHint).toBe(false);
    }

    // MCP Apps Interactive UI linkage on interactive tools
    for (const interactiveName of ["search_rcfes", "get_facility_profile", "compare_rcfes"]) {
      const t = tools.tools.find((item) => item.name === interactiveName) as
        | { _meta?: { ui?: { resourceUri?: string }; "ui/resourceUri"?: string } }
        | undefined;
      expect(t?._meta?.ui?.resourceUri).toBe("ui://rcfe/catalog-app.html");
      expect(t?._meta?.["ui/resourceUri"]).toBe("ui://rcfe/catalog-app.html");
    }

    // Valid search with city + radius_miles returns both text content and structuredContent
    const res = await client.callTool({
      name: "search_rcfes",
      arguments: { city: "Rocklin", radius_miles: 10, zero_type_a: true },
    });
    expect(res.isError).toBeFalsy();
    const parsed = JSON.parse(getFirstTextContent(res));
    expect(parsed.total_matching).toBe(2);
    expect(parsed.search_center.resolvedFrom).toBe("city_centroid");
    expect(parsed.results[0].canonical_url).toBe("https://californiaresidentialcarefacility.com/facility/312700311");
    expect(parsed.results[0].markdown_url).toBe("https://californiaresidentialcarefacility.com/facility/312700311.md");
    expect((res.structuredContent as Record<string, unknown>)?.["kind"]).toBe("search_rcfes");
    expect((res.structuredContent as Record<string, unknown>)?.["total_matching"]).toBe(2);

    // ALW filter enforces can_route_paid_leads === false
    const alwRes = await client.callTool({
      name: "search_rcfes",
      arguments: { alw_only: true },
    });
    const alwParsed = JSON.parse(getFirstTextContent(alwRes));
    expect(alwParsed.total_matching).toBe(1);
    expect(alwParsed.results[0].facility.accepts_alw_medi_cal).toBe(true);
    expect(alwParsed.results[0].facility.can_route_paid_leads).toBe(false);

    // Invalid lat without lng returns clean MCP error
    const badRes = await client.callTool({
      name: "search_rcfes",
      arguments: { lat: 38.79, radius_miles: 10 },
    });
    expect(badRes.isError).toBe(true);
  });

  it("returns full profile with regulatory warning for Closed facilities and error for unknown IDs", async () => {
    const { client } = await connectPair();

    const closedRes = await client.callTool({
      name: "get_facility_profile",
      arguments: { cdss_facility_number: "317009999" },
    });
    expect(closedRes.isError).toBeFalsy();
    const closedData = JSON.parse(getFirstTextContent(closedRes));
    expect(closedData.facility.license_status).toBe("Closed");
    expect(closedData.facility.can_route_paid_leads).toBe(false);
    expect(closedData.status_warning).toContain("CLOSED");

    const missingRes = await client.callTool({
      name: "get_facility_profile",
      arguments: { cdss_facility_number: "999999999" },
    });
    expect(missingRes.isError).toBe(true);
  });

  it("compares facilities side-by-side, reports stats, and serves MCP resources", async () => {
    const { client } = await connectPair();

    const cmpRes = await client.callTool({
      name: "compare_rcfes",
      arguments: { cdss_facility_numbers: ["312700311", "347000111", "999999999"] },
    });
    const cmpData = JSON.parse(getFirstTextContent(cmpRes));
    expect(cmpData.comparison_matrix).toHaveLength(2);
    expect(cmpData.missing_ids).toEqual(["999999999"]);
    expect(cmpData.share_compare_url).toBe(
      "https://californiaresidentialcarefacility.com/compare?ids=312700311,347000111",
    );
    expect((cmpRes.structuredContent as Record<string, unknown>)?.["kind"]).toBe("compare_rcfes");

    const statsRes = await client.callTool({
      name: "get_california_rcfe_stats",
      arguments: { county: "Placer" },
    });
    const statsData = JSON.parse(getFirstTextContent(statsRes));
    expect(statsData.scope).toBe("PLACER COUNTY, CA");
    expect(statsData.totals.geocoded_facilities).toBe(13034);

    // MCP Apps Interactive UI resource (SEP-1865: ChatGPT, Claude, Antigravity)
    const appUi = await client.readResource({ uri: "ui://rcfe/catalog-app.html" });
    const appContent = appUi.contents[0] as { mimeType?: string; text?: string };
    expect(appContent.mimeType).toBe("text/html;profile=mcp-app");
    expect(appContent.text).toContain("<!doctype html>");
    expect(appContent.text).toContain('<div id="app"></div>');
    expect(appContent.text).toContain("California RCFE Catalog");

    const guide = await client.readResource({ uri: "rcfe://guides/california-regulations" });
    expect((guide.contents[0] as { text: string }).text).toContain("H&S Code § 1569.47");

    const facRes = await client.readResource({ uri: "rcfe://facility/312700311" });
    const facJson = JSON.parse((facRes.contents[0] as { text: string }).text);
    expect(facJson.cdss_facility_number).toBe("312700311");

    // Curated MCP Prompts
    const prompts = await client.listPrompts();
    expect(prompts.prompts.map((p) => p.name).sort()).toEqual([
      "check_facility_safety_record",
      "find_medi_cal_alw_homes",
      "find_safe_board_and_care",
    ]);
    const promptMsg = await client.getPrompt({
      name: "find_safe_board_and_care",
      arguments: { city: "Rocklin" },
    });
    expect(promptMsg.messages[0]?.content.type).toBe("text");
  });
});
