import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createDb } from "@rcfe/db";
import dotenv from "dotenv";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createMcpHttpServer } from "./http.js";
import { createPostgresRcfeRepository } from "./repository.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../..");
dotenv.config({ path: path.join(REPO_ROOT, ".env") });
dotenv.config();

function getJson(result: Record<string, unknown>): any {
  assert.ok(!result["isError"], `Unexpected MCP tool error: ${JSON.stringify(result)}`);
  const list = result["content"] as Array<{ type: string; text?: string }> | undefined;
  const text = list?.[0]?.text;
  assert.ok(typeof text === "string", "Missing text payload");
  return JSON.parse(text);
}

async function runFiveGoldenScenarios(client: Client, label: string): Promise<void> {
  const timingsMs: Record<string, number> = {};

  // Scenario 1: Hyper-local launch wedge (city + radius centroid resolution + <=6 beds + zero Type A)
  const t1 = performance.now();
  const s1 = getJson(
    await client.callTool({
      name: "search_rcfes",
      arguments: {
        city: "Rocklin",
        radius_miles: 10,
        max_capacity: 6,
        zero_type_a: true,
        limit: 5,
      },
    }),
  );
  timingsMs["1_rocklin_6bed_zero_type_a"] = Math.round(performance.now() - t1);
  assert.ok(s1.total_matching > 10, `Expected >10 Rocklin-area 6-bed homes, got ${s1.total_matching}`);
  assert.equal(s1.search_center?.resolvedFrom, "city_centroid");
  for (const hit of s1.results) {
    assert.equal(hit.facility.license_status, "Licensed");
    assert.ok(hit.facility.capacity <= 6);
    assert.equal(hit.facility.compliance_summary_reported.type_a_citations, 0);
    assert.ok(hit.distance_miles !== null && hit.distance_miles <= 10.05);
  }

  // Scenario 2: Medi-Cal ALW compliance check in Sacramento County
  const t2 = performance.now();
  const s2 = getJson(
    await client.callTool({
      name: "search_rcfes",
      arguments: {
        county: "Sacramento",
        alw_only: true,
        limit: 10,
      },
    }),
  );
  timingsMs["2_sacramento_alw"] = Math.round(performance.now() - t2);
  assert.ok(s2.total_matching > 20, `Expected >20 Sacramento ALW homes, got ${s2.total_matching}`);
  for (const hit of s2.results) {
    assert.equal(hit.facility.accepts_alw_medi_cal, true);
    assert.equal(hit.facility.can_route_paid_leads, false, "Anti-Kickback guardrail violated!");
  }

  // Scenario 3: Compliance deep-dive on cited Rocklin facility 312700311
  const t3 = performance.now();
  const s3 = getJson(
    await client.callTool({
      name: "get_facility_profile",
      arguments: { cdss_facility_number: "312700311" },
    }),
  );
  timingsMs["3_profile_312700311"] = Math.round(performance.now() - t3);
  assert.equal(s3.facility.cdss_facility_number, "312700311");
  assert.equal(s3.status_warning, null);
  assert.ok(s3.facility.compliance_summary_reported.plain_english_notes.length >= 1);
  assert.equal(
    s3.facility.provenance.source_url,
    "https://www.ccld.dss.ca.gov/carefacilitysearch/FacDetail/312700311",
  );

  // Scenario 4: Side-by-side comparison of 3 Rocklin-area homes from Scenario 1
  const compareIds = s1.results.slice(0, 3).map((r: any) => r.facility.cdss_facility_number);
  const t4 = performance.now();
  const s4 = getJson(
    await client.callTool({
      name: "compare_rcfes",
      arguments: { cdss_facility_numbers: compareIds },
    }),
  );
  timingsMs["4_compare_3_homes"] = Math.round(performance.now() - t4);
  assert.equal(s4.comparison_matrix.length, 3);
  assert.equal(s4.missing_ids.length, 0);

  // Scenario 5: Probation / Closed safety check (find an actual Probation facility, verify warning + blocked lead routing)
  const t5 = performance.now();
  const probSearch = getJson(
    await client.callTool({
      name: "search_rcfes",
      arguments: { license_status: "Probation", limit: 1 },
    }),
  );
  assert.ok(probSearch.results.length === 1, "Expected at least 1 Probation facility in CA");
  const probId = probSearch.results[0].facility.cdss_facility_number;
  const probProfile = getJson(
    await client.callTool({
      name: "get_facility_profile",
      arguments: { cdss_facility_number: probId },
    }),
  );
  timingsMs["5_probation_safety_check"] = Math.round(performance.now() - t5);
  assert.equal(probProfile.facility.license_status, "Probation");
  assert.equal(probProfile.facility.can_route_paid_leads, false);
  assert.ok(
    typeof probProfile.status_warning === "string" && probProfile.status_warning.includes("PROBATION"),
  );

  // Bonus: Statewide stats & resource check
  const t6 = performance.now();
  const stats = getJson(await client.callTool({ name: "get_california_rcfe_stats", arguments: {} }));
  timingsMs["6_statewide_stats"] = Math.round(performance.now() - t6);
  assert.equal(stats.totals.total_facilities, 13362);
  assert.ok(stats.totals.geocoded_facilities >= 13000);

  const guide = await client.readResource({ uri: "rcfe://guides/california-regulations" });
  assert.ok((guide.contents[0] as { text: string }).text.includes("Title 22"));

  console.log(`[PASS] ${label}: all 5 Golden Scenarios + stats/resources verified`, {
    rocklinMatches: s1.total_matching,
    sacramentoAlwMatches: s2.total_matching,
    probationCheckedId: probId,
    timingsMs,
  });
}

async function main(): Promise<void> {
  // 1. Verify Streamable HTTP transport against live PostGIS
  const conn = createDb(process.env.DATABASE_URL);
  const repo = createPostgresRcfeRepository(conn.db);
  const httpServer = createMcpHttpServer(repo);

  await new Promise<void>((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  const addr = httpServer.address();
  assert.ok(addr && typeof addr === "object");
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status: string };
    assert.equal(healthJson.status, "ok");

    const httpClient = new Client({ name: "live-http-verifier", version: "0.1.0" });
    const httpTransport = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`));
    await httpClient.connect(httpTransport);
    try {
      await runFiveGoldenScenarios(httpClient, "Streamable HTTP (/mcp)");
    } finally {
      await httpClient.close();
    }
  } finally {
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await conn.close();
  }

  // 2. Verify stdio transport by spawning the real built/tsx stdio server
  const stdioClient = new Client({ name: "live-stdio-verifier", version: "0.1.0" });
  const stdioTransport = new StdioClientTransport({
    command: "npx",
    args: ["tsx", path.join(__dirname, "stdio.ts")],
    cwd: path.resolve(__dirname, ".."),
    stderr: "pipe",
  });
  await stdioClient.connect(stdioTransport);
  try {
    await runFiveGoldenScenarios(stdioClient, "Stdio Transport (stdio.ts)");
  } finally {
    await stdioClient.close();
  }
}

main().catch((err) => {
  console.error("Live MCP verification failed:", err);
  process.exit(1);
});
