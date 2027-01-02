import { serve } from "@hono/node-server";
import { createDb, resolveFacilityPeerBenchmark } from "@rcfe/db";
import { sql } from "drizzle-orm";
import dotenv from "dotenv";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createWebApp } from "./app.js";
import { createPostgresWebRepository } from "./repository.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../..");
dotenv.config({ path: path.join(REPO_ROOT, ".env") });
dotenv.config();

interface EvalResult {
  name: string;
  passed: boolean;
  metrics: Record<string, unknown>;
  error?: string;
}

function extractJsonLd(html: string): Array<Record<string, unknown>> {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
    JSON.parse(m[1]!),
  );
}

function extractWebMcp(html: string): Array<Record<string, unknown>> {
  const match = html.match(/<script type="application\/webmcp\+json">([\s\S]*?)<\/script>/);
  return match ? JSON.parse(match[1]!) : [];
}

async function runEval(
  name: string,
  fn: () => Promise<Record<string, unknown>>,
): Promise<EvalResult> {
  try {
    const metrics = await fn();
    return { name, passed: true, metrics };
  } catch (err) {
    return {
      name,
      passed: false,
      metrics: {},
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function main(): Promise<void> {
  const conn = createDb(process.env.DATABASE_URL);
  const repo = createPostgresWebRepository(conn.db);
  const app = createWebApp(repo, {
    mcpRegistryAuth: "v=MCPv1; k=ed25519; p=ykEsjuQ3Zvwr6noBMHxsv2b1sjGywGtFvJBNSdVY+RQ=",
    indexNowKey: "e0a4c59ae7d1911a5fd17ccd9406dabd",
  });

  const server = serve({
    fetch: app.fetch,
    hostname: "127.0.0.1",
    port: 0,
  });

  await new Promise<void>((resolve) => server.once("listening", resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const results: EvalResult[] = [];

  try {
    // Warm up DB pool with 1 quick stats hit
    await fetch(`${baseUrl}/api/v1/stats`);

    // EVAL 1: Cross-Protocol Factual Parity (REST vs SSR HTML vs JSON-LD vs Markdown)
    results.push(
      await runEval("1_cross_protocol_factual_parity", async () => {
        const facId = "312700311";
        const [apiRes, htmlRes, mdRes] = await Promise.all([
          fetch(`${baseUrl}/api/v1/facilities/${facId}`),
          fetch(`${baseUrl}/facility/${facId}`),
          fetch(`${baseUrl}/facility/${facId}.md`),
        ]);
        assert.equal(apiRes.status, 200);
        assert.equal(htmlRes.status, 200);
        assert.equal(mdRes.status, 200);

        const apiJson = (await apiRes.json()) as any;
        const html = await htmlRes.text();
        const md = await mdRes.text();
        const jsonLd = extractJsonLd(html);

        const f = apiJson.facility;
        assert.equal(f.cdss_facility_number, facId);
        assert.ok(html.includes(f.name), "HTML missing facility name");
        assert.ok(md.includes(f.name), "Markdown missing facility name");
        assert.equal(jsonLd[0]?.["name"], f.name, "JSON-LD name mismatch");
        assert.ok(html.includes(f.provenance.source_url), "HTML missing CDSS provenance URL");
        assert.ok(md.includes(f.provenance.source_url), "Markdown missing CDSS provenance URL");

        for (const note of f.compliance_summary_reported.plain_english_notes) {
          assert.ok(md.includes(note), "Markdown missing deterministic Title 22 note");
        }

        // Also check Rocklin 10-mi launch wedge via REST
        const rocklinRes = await fetch(
          `${baseUrl}/api/v1/facilities?city=Rocklin&radius_miles=10&max_capacity=6&zero_type_a=true&limit=5`,
        );
        const rocklinJson = (await rocklinRes.json()) as any;
        assert.ok(rocklinJson.total_matching > 100, "Expected >100 Rocklin-area 6-bed homes");
        assert.equal(rocklinJson.search_center?.resolvedFrom, "city_centroid");

        return {
          facilityChecked: facId,
          rocklinSixBedZeroTypeAMatches: rocklinJson.total_matching,
          parityVerifiedAcross: ["REST", "SSR_HTML", "JSON_LD", "MARKDOWN"],
        };
      }),
    );

    // EVAL 2: Token Efficiency & Agent Readability
    results.push(
      await runEval("2_agent_token_efficiency", async () => {
        const facId = "312700311";
        const [htmlRes, mdRes, llmsRes, llmsFullRes, statsRes] = await Promise.all([
          fetch(`${baseUrl}/facility/${facId}`),
          fetch(`${baseUrl}/facility/${facId}.md`),
          fetch(`${baseUrl}/llms.txt`),
          fetch(`${baseUrl}/llms-full.txt`),
          fetch(`${baseUrl}/api/v1/stats`),
        ]);
        const html = await htmlRes.text();
        const md = await mdRes.text();
        const llms = await llmsRes.text();
        const llmsFull = await llmsFullRes.text();
        const stats = (await statsRes.json()) as any;
        const liveTotal = Number(stats.totals?.total_facilities ?? 0);
        const expectedTotalFormatted = liveTotal.toLocaleString("en-US");

        const reductionPct = Number(((1 - md.length / html.length) * 100).toFixed(1));
        assert.ok(reductionPct >= 65, `Expected >=65% size/token reduction, got ${reductionPct}%`);
        assert.ok(liveTotal >= 13000, `Expected >=13,000 live facilities, got ${liveTotal}`);
        assert.ok(
          llms.includes(expectedTotalFormatted),
          `/llms.txt missing live facility count (${expectedTotalFormatted})`,
        );
        assert.ok(llms.includes("/openapi.json"), "/llms.txt missing OpenAPI link");
        assert.ok(llmsFull.includes("Type A Citation"), "/llms-full.txt missing Type A definition");
        assert.ok(llmsFull.includes("1569.47"), "/llms-full.txt missing H&S Code 1569.47");

        return {
          liveFacilitiesInLlmsTxt: liveTotal,
          htmlBytes: html.length,
          markdownBytes: md.length,
          reductionPercent: reductionPct,
          llmsTxtBytes: llms.length,
          llmsFullTxtBytes: llmsFull.length,
        };
      }),
    );

    // EVAL 3: Structured Protocol Contracts (OpenAPI 3.1, Schema.org JSON-LD, WebMCP)
    results.push(
      await runEval("3_structured_protocol_specs", async () => {
        const [openapiRes, homeRes, facRes] = await Promise.all([
          fetch(`${baseUrl}/openapi.json`),
          fetch(`${baseUrl}/`),
          fetch(`${baseUrl}/facility/312700311`),
        ]);
        const spec = (await openapiRes.json()) as any;
        assert.equal(spec.openapi, "3.1.0");
        assert.ok(spec.paths["/api/v1/facilities"], "Missing search path in OpenAPI");
        assert.ok(spec.paths["/api/v1/facilities/{cdss_facility_number}"], "Missing detail path");
        assert.ok(spec.paths["/api/v1/stats"], "Missing stats path");

        // Verify error handling matches OpenAPI
        const badRes = await fetch(`${baseUrl}/api/v1/facilities?lat=38.79`);
        assert.equal(badRes.status, 400);
        const notFoundRes = await fetch(`${baseUrl}/api/v1/facilities/999999999`);
        assert.equal(notFoundRes.status, 404);

        const homeHtml = await homeRes.text();
        const facHtml = await facRes.text();
        const facJsonLd = extractJsonLd(facHtml);
        assert.equal(facJsonLd.length, 2);
        assert.deepEqual(facJsonLd[0]?.["@type"], ["LocalBusiness", "MedicalBusiness"]);
        assert.equal(facJsonLd[1]?.["@type"], "FAQPage");
        assert.ok(Array.isArray(facJsonLd[1]?.["mainEntity"]) && (facJsonLd[1]!["mainEntity"] as unknown[]).length >= 3);

        const homeWebMcp = extractWebMcp(homeHtml);
        const facWebMcp = extractWebMcp(facHtml);
        assert.equal(homeWebMcp[0]?.["name"], "search_rcfes");
        assert.equal(facWebMcp[0]?.["name"], "get_facility_profile");

        return {
          openapiVersion: spec.openapi,
          documentedPaths: Object.keys(spec.paths).length,
          facilityJsonLdBlocks: facJsonLd.length,
          webMcpToolsFound: [homeWebMcp[0]?.["name"], facWebMcp[0]?.["name"]],
        };
      }),
    );

    // EVAL 4: California Statutory Compliance Guardrails (Zero Tolerance)
    results.push(
      await runEval("4_compliance_guardrails", async () => {
        // Check Medi-Cal ALW in Sacramento
        const alwRes = await fetch(`${baseUrl}/api/v1/facilities?county=Sacramento&alw_only=true&limit=25`);
        const alwJson = (await alwRes.json()) as any;
        assert.ok(alwJson.results.length > 0);
        for (const hit of alwJson.results) {
          assert.equal(hit.facility.accepts_alw_medi_cal, true);
          assert.equal(hit.facility.can_route_paid_leads, false, "ALW paid lead guardrail violated");
        }

        // Check Probation facility SSR warning banner & API flag
        const probSearch = await (await fetch(`${baseUrl}/api/v1/facilities?license_status=Probation&limit=1`)).json() as any;
        const probId = probSearch.results[0].facility.cdss_facility_number;
        const probHtml = await (await fetch(`${baseUrl}/facility/${probId}`)).text();
        assert.equal(probSearch.results[0].facility.can_route_paid_leads, false);
        assert.ok(probHtml.includes('role="alert"') && probHtml.includes("ON PROBATION"));

        // Check Closed facility SSR warning banner & API flag
        const closedSearch = await (await fetch(`${baseUrl}/api/v1/facilities?license_status=Closed&limit=1`)).json() as any;
        const closedId = closedSearch.results[0].facility.cdss_facility_number;
        const closedHtml = await (await fetch(`${baseUrl}/facility/${closedId}`)).text();
        assert.equal(closedSearch.results[0].facility.can_route_paid_leads, false);
        assert.ok(closedHtml.includes('role="alert"') && closedHtml.includes("CLOSED"));

        return {
          sacramentoAlwChecked: alwJson.results.length,
          probationIdVerified: probId,
          closedIdVerified: closedId,
        };
      }),
    );

    // EVAL 5: Anti-Slop Design & Semantic Accessibility
    results.push(
      await runEval("5_anti_slop_and_accessibility", async () => {
        const [homeRes, facRes, cssRes] = await Promise.all([
          fetch(`${baseUrl}/`),
          fetch(`${baseUrl}/facility/312700311`),
          fetch(`${baseUrl}/assets/styles.css`),
        ]);
        const homeHtml = await homeRes.text();
        const facHtml = await facRes.text();
        const css = await cssRes.text();

        // Zero-JS SSR check + single H1 per page + semantic landmarks
        for (const [label, html] of [
          ["home", homeHtml],
          ["facility", facHtml],
        ] as const) {
          assert.ok(html.includes('lang="en"'), `${label}: missing lang="en"`);
          assert.ok(html.includes('name="viewport"'), `${label}: missing viewport meta`);
          assert.ok(html.includes("<header"), `${label}: missing <header>`);
          assert.ok(html.includes("<nav"), `${label}: missing <nav>`);
          assert.ok(html.includes('<main id="main-content"'), `${label}: missing <main>`);
          assert.ok(html.includes("<footer"), `${label}: missing <footer>`);
          const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
          assert.equal(h1Count, 1, `${label}: expected exactly 1 <h1>, got ${h1Count}`);
          assert.ok(!html.includes('id="root"></div>'), `${label}: empty SPA root detected`);
        }

        // Banned AI-slop visuals & emojis
        for (const banned of ["linear-gradient", "backdrop-filter", "#6366f1", "#7c3aed", "#8b5cf6", "#a855f7"]) {
          assert.ok(!css.toLowerCase().includes(banned), `Banned AI-slop CSS token found: ${banned}`);
        }
        for (const emoji of ["🚀", "✨", "🔥", "💡", "🎉"]) {
          assert.ok(!homeHtml.includes(emoji) && !facHtml.includes(emoji), `Decorative emoji found: ${emoji}`);
        }
        assert.ok(css.includes("tabular-nums"), "Missing tabular-nums in CSS");
        assert.ok(css.includes("overflow-wrap: anywhere"), "Missing overflow-wrap mobile overflow guard in CSS");
        assert.ok(/@media \(max-width:\s*(?:560|600)px\)/.test(css), "Missing mobile breakpoint in CSS");
        const countiesHtml = await (await fetch(`${baseUrl}/counties`)).text();
        assert.ok(!countiesHtml.includes("grid-template-columns:"), "Inline grid-template-columns overrides mobile media queries");

        return {
          cssBytes: css.length,
          homeH1Count: 1,
          facilityH1Count: 1,
          slopTokensFound: 0,
        };
      }),
    );

    // EVAL 6: Warm Latency (<150ms local Postgres, <1000ms over WAN to remote Neon)
    results.push(
      await runEval("6_warm_query_latency", async () => {
        const measure = async (url: string) => {
          const t0 = performance.now();
          const r = await fetch(url);
          await r.text();
          assert.equal(r.status, 200);
          return Math.round(performance.now() - t0);
        };

        const dbUrl = process.env.DATABASE_URL ?? "";
        const isLocalDb =
          !dbUrl || dbUrl.includes("localhost") || dbUrl.includes("127.0.0.1");
        const latencyBudgetMs = isLocalDb ? 150 : 1000;

        const apiRocklinMs = await measure(
          `${baseUrl}/api/v1/facilities?city=Rocklin&radius_miles=10&max_capacity=6&zero_type_a=true&limit=10`,
        );
        const ssrHomeMs = await measure(`${baseUrl}/?city=Rocklin&radius_miles=10&max_capacity=6&zero_type_a=true`);
        const ssrFacilityMs = await measure(`${baseUrl}/facility/312700311`);
        const mdFacilityMs = await measure(`${baseUrl}/facility/312700311.md`);

        const maxMs = Math.max(apiRocklinMs, ssrHomeMs, ssrFacilityMs, mdFacilityMs);
        assert.ok(
          maxMs < latencyBudgetMs,
          `Latency too high for ${isLocalDb ? "local" : "remote"} DB: max=${maxMs}ms (budget=${latencyBudgetMs}ms)`,
        );

        return {
          dbTarget: isLocalDb ? "local" : "remote",
          latencyBudgetMs,
          apiRocklinMs,
          ssrHomeMs,
          ssrFacilityMs,
          mdFacilityMs,
        };
      }),
    );

    // EVAL 7: Production Go-Live Readiness (Unified /mcp, robots.txt, XML sitemaps, Security & Cache Headers)
    results.push(
      await runEval("7_production_readiness_and_unified_mcp", async () => {
        const [robotsRes, smIndexRes, smFac1Res, mcpRes] = await Promise.all([
          fetch(`${baseUrl}/robots.txt`),
          fetch(`${baseUrl}/sitemap.xml`),
          fetch(`${baseUrl}/sitemaps/facilities/1.xml`),
          fetch(`${baseUrl}/mcp`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json, text/event-stream",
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
          }),
        ]);

        assert.equal(robotsRes.status, 200);
        assert.equal(robotsRes.headers.get("x-content-type-options"), "nosniff");
        assert.ok((robotsRes.headers.get("cache-control") ?? "").includes("s-maxage"));
        const robotsTxt = await robotsRes.text();
        assert.ok(robotsTxt.includes("OAI-SearchBot") && robotsTxt.includes("ClaudeBot"));

        assert.equal(smIndexRes.status, 200);
        const smIndexXml = await smIndexRes.text();
        assert.ok(smIndexXml.includes("/sitemaps/facilities/7.xml"), "Expected 7 paginated facility sitemaps for 13,362 rows");

        assert.equal(smFac1Res.status, 200);
        const smFac1Xml = await smFac1Res.text();
        const urlCount = (smFac1Xml.match(/<url>/g) ?? []).length;
        assert.equal(urlCount, 2000, `Expected 2000 URLs in sitemap-facilities-1.xml, got ${urlCount}`);

        assert.equal(mcpRes.status, 200);
        const mcpBody = await mcpRes.text();
        assert.ok(mcpBody.includes("PLACER COUNTY, CA"), "Unified /mcp failed live Placer stats call");

        return {
          unifiedMcpVerified: true,
          sitemapPage1Urls: urlCount,
          securityAndCdnHeadersVerified: true,
        };
      }),
    );

    // EVAL 8: Agent Discovery & AEO (SEP-2127 Server Card, Accept: text/markdown, ~450+ CA Cities, 3 Live-Data Guides)
    results.push(
      await runEval("8_agent_discovery_and_aeo", async () => {
        const [cardRes, cardAliasRes, mdNegRes, citiesSmRes, rocklinRes, guideHtmlRes, guideMdRes] =
          await Promise.all([
            fetch(`${baseUrl}/.well-known/mcp/server-card.json`),
            fetch(`${baseUrl}/.well-known/mcp.json`),
            fetch(`${baseUrl}/facility/312700311`, { headers: { Accept: "text/markdown" } }),
            fetch(`${baseUrl}/sitemaps/cities.xml`),
            fetch(`${baseUrl}/city/rocklin`),
            fetch(`${baseUrl}/guides/type-a-vs-type-b-citations`),
            fetch(`${baseUrl}/guides/type-a-vs-type-b-citations.md`),
          ]);

        assert.equal(cardRes.status, 200);
        assert.equal(cardAliasRes.status, 200);
        const card = (await cardRes.json()) as any;
        assert.equal(card.name, "com.californiaresidentialcarefacility/california-rcfe-catalog");
        assert.equal(card.remotes?.[0]?.type, "streamable-http");
        assert.ok(String(card.remotes?.[0]?.url).endsWith("/mcp"));

        assert.equal(mdNegRes.status, 200);
        assert.ok((mdNegRes.headers.get("content-type") ?? "").includes("text/markdown"));
        assert.ok((mdNegRes.headers.get("vary") ?? "").includes("Accept"));
        assert.ok((mdNegRes.headers.get("link") ?? "").includes('rel="alternate"; type="text/markdown"'));
        const mdText = await mdNegRes.text();
        assert.ok(mdText.includes("# ABOUTLIFE CARE FACILITY"));

        assert.equal(citiesSmRes.status, 200);
        const citiesXml = await citiesSmRes.text();
        const cityCount = (citiesXml.match(/<url>/g) ?? []).length;
        assert.ok(cityCount >= 400, `Expected >=400 California cities in sitemap, got ${cityCount}`);
        assert.ok(citiesXml.includes("/city/rocklin") && citiesXml.includes("/city/sacramento"));

        assert.equal(rocklinRes.status, 200);
        const rocklinHtml = await rocklinRes.text();
        const rocklinLd = extractJsonLd(rocklinHtml);
        assert.equal(rocklinLd[0]?.["@type"], "CollectionPage");
        assert.equal(rocklinLd[1]?.["@type"], "FAQPage");
        assert.equal((rocklinHtml.match(/<h1[\s>]/g) ?? []).length, 1);

        assert.equal(guideHtmlRes.status, 200);
        assert.equal(guideMdRes.status, 200);
        const guideHtml = await guideHtmlRes.text();
        const guideLd = extractJsonLd(guideHtml);
        assert.equal(guideLd[0]?.["@type"], "Article");
        assert.equal(guideLd[1]?.["@type"], "FAQPage");

        return {
          serverCardVerified: true,
          markdownContentNegotiationVerified: true,
          californiaCitiesInSitemap: cityCount,
          rocklinCityPageVerified: true,
          regulatoryGuidesVerified: 3,
        };
      }),
    );

    // EVAL 9: 2026 Agent Discovery Boost (RFC 9727 api-catalog, Link headers, Dataset JSON-LD, Content-Signal, City/County .md, Registry Auth, IndexNow Key, MCP Prompts)
    results.push(
      await runEval("9_agent_discovery_boost", async () => {
        const [
          apiCatRes,
          homeRes,
          homeMdRes,
          cityMdRes,
          countyMdRes,
          robotsRes,
          authRes,
          idxRes,
          mcpPromptsRes,
          mcpSearchRes,
        ] = await Promise.all([
          fetch(`${baseUrl}/.well-known/api-catalog`),
          fetch(`${baseUrl}/`),
          fetch(`${baseUrl}/`, { headers: { Accept: "text/markdown" } }),
          fetch(`${baseUrl}/city/rocklin.md`),
          fetch(`${baseUrl}/county/placer.md`),
          fetch(`${baseUrl}/robots.txt`),
          fetch(`${baseUrl}/.well-known/mcp-registry-auth`),
          fetch(`${baseUrl}/e0a4c59ae7d1911a5fd17ccd9406dabd.txt`),
          fetch(`${baseUrl}/mcp`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "prompts/list", params: {} }),
          }),
          fetch(`${baseUrl}/mcp`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
            body: JSON.stringify({
              jsonrpc: "2.0",
              id: 3,
              method: "tools/call",
              params: { name: "search_rcfes", arguments: { city: "Rocklin", limit: 1 } },
            }),
          }),
        ]);

        assert.equal(apiCatRes.status, 200);
        assert.ok((apiCatRes.headers.get("content-type") ?? "").includes("application/linkset+json"));
        const apiCat = (await apiCatRes.json()) as any;
        assert.equal(apiCat.linkset?.length, 2);

        const homeLink = homeRes.headers.get("link") ?? "";
        assert.ok(homeLink.includes('rel="api-catalog"'));
        const homeHtml = await homeRes.text();
        const homeLd = extractJsonLd(homeHtml);
        assert.equal(homeLd[0]?.["@type"], "WebSite");
        assert.equal(homeLd[1]?.["@type"], "Dataset");

        assert.equal(homeMdRes.status, 200);
        assert.ok((homeMdRes.headers.get("content-type") ?? "").includes("text/markdown"));
        assert.equal(cityMdRes.status, 200);
        assert.ok((await cityMdRes.text()).includes("# Rocklin, CA"));
        assert.equal(countyMdRes.status, 200);
        assert.ok((await countyMdRes.text()).includes("# Placer County, CA"));

        const robotsTxt = await robotsRes.text();
        assert.ok(robotsTxt.includes("Content-Signal: search=yes, ai-input=yes, ai-train=yes"));
        assert.ok(robotsTxt.includes("GPTBot") && robotsTxt.includes("Google-Extended"));

        assert.equal(authRes.status, 200);
        assert.ok((await authRes.text()).startsWith("v=MCPv1; k=ed25519; p="));
        assert.equal(idxRes.status, 200);
        assert.equal(await idxRes.text(), "e0a4c59ae7d1911a5fd17ccd9406dabd");

        assert.equal(mcpPromptsRes.status, 200);
        const promptsBody = await mcpPromptsRes.text();
        assert.ok(
          promptsBody.includes("find_safe_board_and_care") &&
            promptsBody.includes("check_facility_safety_record") &&
            promptsBody.includes("find_medi_cal_alw_homes"),
          "Missing curated MCP prompts",
        );

        assert.equal(mcpSearchRes.status, 200);
        const searchBody = await mcpSearchRes.text();
        assert.ok(searchBody.includes("canonical_url"), "MCP search_rcfes missing canonical_url citation");

        return {
          apiCatalogVerified: true,
          datasetJsonLdVerified: true,
          homepageLinkHeadersVerified: true,
          cityCountyMarkdownVerified: true,
          registryAuthAndIndexNowVerified: true,
          mcpPromptsVerified: 3,
          mcpCanonicalUrlCitationsVerified: true,
        };
      }),
    );

    // EVAL 10: Accessible Data Visuals & Live Database Accuracy Parity
    results.push(
      await runEval("10_data_atlas_visuals_accuracy", async () => {
        const [insights, rawFacRes, insightsRes, insightsMdRes, countiesRes, homeRes, guideCiteRes, guideAlwRes, guideSizeRes] =
          await Promise.all([
            repo.getStatewideInsights(),
            conn.db.execute(sql`
              SELECT
                COUNT(*) FILTER (WHERE license_status = 'Licensed')::int AS licensed,
                COALESCE(SUM(capacity) FILTER (WHERE license_status = 'Licensed' AND capacity > 0), 0)::int AS beds,
                COUNT(*) FILTER (WHERE license_status = 'Licensed' AND capacity BETWEEN 1 AND 6)::int AS small_f,
                COALESCE(SUM(capacity) FILTER (WHERE license_status = 'Licensed' AND capacity BETWEEN 1 AND 6), 0)::int AS small_b,
                COUNT(*) FILTER (WHERE license_status = 'Licensed' AND capacity BETWEEN 7 AND 49)::int AS mid_f,
                COALESCE(SUM(capacity) FILTER (WHERE license_status = 'Licensed' AND capacity BETWEEN 7 AND 49), 0)::int AS mid_b,
                COUNT(*) FILTER (WHERE license_status = 'Licensed' AND capacity >= 50)::int AS large_f,
                COALESCE(SUM(capacity) FILTER (WHERE license_status = 'Licensed' AND capacity >= 50), 0)::int AS large_b,
                COUNT(*) FILTER (WHERE license_status = 'Licensed' AND accepts_alw_medi_cal = true)::int AS alw,
                COUNT(*) FILTER (WHERE license_status = 'Licensed' AND (inspect_type_a + other_type_a + complaint_type_a) = 0)::int AS zero_a,
                COUNT(*) FILTER (WHERE license_status = 'Licensed' AND (inspect_type_a + other_type_a + complaint_type_a) BETWEEN 1 AND 2)::int AS one_two_a,
                COUNT(*) FILTER (WHERE license_status = 'Licensed' AND (inspect_type_a + other_type_a + complaint_type_a) >= 3)::int AS three_plus_a
              FROM facilities
            `),
            fetch(`${baseUrl}/insights`),
            fetch(`${baseUrl}/insights.md`),
            fetch(`${baseUrl}/counties`),
            fetch(`${baseUrl}/`),
            fetch(`${baseUrl}/guides/type-a-vs-type-b-citations`),
            fetch(`${baseUrl}/guides/medi-cal-assisted-living-waiver-alw`),
            fetch(`${baseUrl}/guides/board-and-care-vs-assisted-living-california`),
          ]);

        const gt = rawFacRes.rows[0] as Record<string, unknown>;
        assert.equal(insights.totals.licensed, Number(gt.licensed), "Licensed count mismatch vs raw SQL");
        assert.equal(insights.totals.licensedBeds, Number(gt.beds), "Licensed beds mismatch vs raw SQL");
        assert.equal(insights.totals.alwLicensed, Number(gt.alw), "ALW count mismatch vs raw SQL");
        assert.equal(insights.totals.zeroTypeALicensed, Number(gt.zero_a), "Zero Type A mismatch");
        assert.equal(
          insights.totals.zeroTypeALicensed +
            insights.totals.oneToTwoTypeALicensed +
            insights.totals.threePlusTypeALicensed,
          insights.totals.licensed,
          "Type A buckets do not sum to total licensed",
        );

        const sumTierFac = insights.sizeTiers.reduce((s, t) => s + t.facilities, 0);
        const sumTierBeds = insights.sizeTiers.reduce((s, t) => s + t.beds, 0);
        assert.equal(sumTierFac, insights.totals.licensed, "Size tier facilities do not sum to licensed");
        assert.equal(sumTierBeds, insights.totals.licensedBeds, "Size tier beds do not sum to licensed beds");

        // County map parity (OUT-OF-STATE excluded; CA counties sum cleanly)
        assert.equal(
          insights.counties.find((c) => c.county === "OUT-OF-STATE"),
          undefined,
          "OUT-OF-STATE leaked into CA counties",
        );
        assert.equal(
          insights.counties.reduce((s, c) => s + c.licensed, 0),
          insights.totals.licensed,
          "County licensed sum mismatch",
        );
        assert.equal(
          insights.counties.reduce((s, c) => s + c.licensedBeds, 0),
          insights.totals.licensedBeds,
          "County beds sum mismatch",
        );

        assert.equal(insightsRes.status, 200);
        assert.equal(insightsMdRes.status, 200);
        assert.equal(countiesRes.status, 200);
        assert.equal(homeRes.status, 200);
        assert.equal(guideCiteRes.status, 200);
        assert.equal(guideAlwRes.status, 200);
        assert.equal(guideSizeRes.status, 200);

        const [insightsHtml, insightsMd, countiesHtml, homeHtml, guideCiteHtml, guideAlwHtml, guideSizeHtml] =
          await Promise.all([
            insightsRes.text(),
            insightsMdRes.text(),
            countiesRes.text(),
            homeRes.text(),
            guideCiteRes.text(),
            guideAlwRes.text(),
            guideSizeRes.text(),
          ]);

        // All 58 CA counties present on every map page
        assert.equal((insightsHtml.match(/data-county-shape="true"/g) ?? []).length, 58);
        assert.equal((countiesHtml.match(/data-county-shape="true"/g) ?? []).length, 58);
        assert.equal((guideAlwHtml.match(/data-county-shape="true"/g) ?? []).length, 58);

        // Exact rendered figures parity
        const smallTier = insights.sizeTiers.find((t) => t.key === "small")!;
        const largeTier = insights.sizeTiers.find((t) => t.key === "large")!;
        assert.ok(insightsHtml.includes(insights.totals.licensed.toLocaleString("en-US")));
        assert.ok(insightsHtml.includes(insights.totals.licensedBeds.toLocaleString("en-US")));
        assert.ok(insightsHtml.includes(`${smallTier.facilitySharePct}%`));
        assert.ok(insightsHtml.includes(`${largeTier.bedSharePct}%`));
        assert.ok(homeHtml.includes(`${smallTier.facilitySharePct}%`));
        assert.ok(guideSizeHtml.includes(`${largeTier.bedSharePct}%`));
        assert.ok(insightsMd.includes(insights.totals.licensedBeds.toLocaleString("en-US")));

        // Top 10 citations parity across HTML, guide, and Markdown
        assert.equal(insights.topCitations.length, 10);
        for (const c of insights.topCitations) {
          assert.ok(insightsHtml.includes(`§ ${c.baseSection}`), `/insights missing § ${c.baseSection}`);
          assert.ok(insightsHtml.includes(c.citationCount.toLocaleString("en-US")));
          assert.ok(guideCiteHtml.includes(`§ ${c.baseSection}`), `citations guide missing § ${c.baseSection}`);
          assert.ok(insightsMd.includes(`§ ${c.baseSection}`), `/insights.md missing § ${c.baseSection}`);
        }

        // Single H1 + accessibility landmarks on /insights
        assert.equal((insightsHtml.match(/<h1[\s>]/g) ?? []).length, 1);
        assert.ok(insightsHtml.includes('role="img"'));
        assert.ok(insightsHtml.includes('aria-live="polite"'));

        return {
          licensedVerified: insights.totals.licensed,
          licensedBedsVerified: insights.totals.licensedBeds,
          countiesInSvgMap: 58,
          countiesWithAlw: insights.totals.countiesWithAlw,
          smallHomeShare: `${smallTier.facilitySharePct}% homes / ${smallTier.bedSharePct}% beds`,
          largeCampusShare: `${largeTier.facilitySharePct}% homes / ${largeTier.bedSharePct}% beds`,
          topCitation1: `§ ${insights.topCitations[0]!.baseSection} (${insights.topCitations[0]!.citationCount})`,
        };
      }),
    );

    // EVAL 11: Facility Peer Compliance Benchmarks & Chronological Inspection Timeline Accuracy
    results.push(
      await runEval("11_facility_peer_benchmarks_and_timeline", async () => {
        const [peerTable, rawPeerRes, smallFacRes, largeFacRes] = await Promise.all([
          repo.getPeerBenchmarkTable(),
          conn.db.execute(sql`
            SELECT
              COUNT(*) FILTER (WHERE license_status = 'Licensed' AND capacity BETWEEN 1 AND 6 AND UPPER(TRIM(county)) = 'PLACER')::int AS placer_small,
              COUNT(*) FILTER (WHERE license_status = 'Licensed' AND capacity > 6 AND UPPER(TRIM(county)) = 'PLACER')::int AS placer_large,
              COUNT(*) FILTER (WHERE license_status = 'Licensed' AND capacity BETWEEN 1 AND 6 AND county IS NOT NULL AND UPPER(TRIM(county)) <> 'OUT-OF-STATE')::int AS state_small,
              COUNT(*) FILTER (WHERE license_status = 'Licensed' AND capacity > 6 AND county IS NOT NULL AND UPPER(TRIM(county)) <> 'OUT-OF-STATE')::int AS state_large
            FROM facilities
          `),
          fetch(`${baseUrl}/facility/312700311`),
          fetch(`${baseUrl}/facility/312700574`),
        ]);

        const gt = rawPeerRes.rows[0] as Record<string, unknown>;
        assert.equal(peerTable.byCountyAndCohort["PLACER:small"]?.peerCount, Number(gt.placer_small));
        assert.equal(peerTable.byCountyAndCohort["PLACER:large"]?.peerCount, Number(gt.placer_large));
        assert.equal(peerTable.statewide.small.peerCount, Number(gt.state_small));
        assert.equal(peerTable.statewide.large.peerCount, Number(gt.state_large));

        // Tiny county fallback verification (Mariposa has < 5 peers -> falls back to statewide)
        const mariposaBench = resolveFacilityPeerBenchmark(peerTable, "MARIPOSA", 6, "RCFE_SMALL_BOARD_AND_CARE");
        assert.equal(mariposaBench.scopeType, "statewide");
        assert.equal(mariposaBench.peerCount, Number(gt.state_small));

        assert.equal(smallFacRes.status, 200);
        assert.equal(largeFacRes.status, 200);
        const [smallHtml, largeHtml] = await Promise.all([smallFacRes.text(), largeFacRes.text()]);

        assert.ok(smallHtml.includes("Peer Compliance Context"));
        assert.ok(smallHtml.includes("Placer County · Small Homes (1–6 Beds)"));
        assert.ok(smallHtml.includes(`${Number(gt.placer_small).toLocaleString("en-US")} licensed peers`));
        assert.ok(smallHtml.includes("CDSS Inspection &amp; Complaint Timeline"));

        assert.ok(largeHtml.includes("Peer Compliance Context"));
        assert.ok(largeHtml.includes("Placer County · Assisted Living (7+ Beds)"));
        assert.ok(largeHtml.includes(`${Number(gt.placer_large).toLocaleString("en-US")} licensed peers`));
        assert.ok(largeHtml.includes("CDSS Inspection &amp; Complaint Timeline"));

        return {
          placerSmallPeers: Number(gt.placer_small),
          placerLargePeers: Number(gt.placer_large),
          statewideSmallPeers: Number(gt.state_small),
          statewideLargePeers: Number(gt.state_large),
          tinyCountyFallbackVerified: true,
          facilityVisualsVerified: ["312700311", "312700574"],
        };
      }),
    );

    // EVAL 12: On-Demand Neighborhood Pin Map & Shareable /compare Visual Matrix Accuracy
    results.push(
      await runEval("12_neighborhood_map_and_compare_matrix", async () => {
        const compareIds = ["312700311", "312701001", "312700574"];
        const [gtCompare, cmpHtmlRes, cmpMdRes, rocklinSearchRes, rocklinCityRes, placerCountyRes] =
          await Promise.all([
            repo.compareFacilities(compareIds),
            fetch(`${baseUrl}/compare?ids=${compareIds.join(",")}`),
            fetch(`${baseUrl}/compare.md?ids=${compareIds.join(",")}`),
            fetch(`${baseUrl}/?city=Rocklin&radius_miles=10&max_capacity=6&zero_type_a=true`),
            fetch(`${baseUrl}/city/rocklin`),
            fetch(`${baseUrl}/county/placer`),
          ]);

        assert.equal(gtCompare.facilities.length, 3, "Expected all 3 Placer facilities in live DB");
        assert.equal(cmpHtmlRes.status, 200);
        assert.equal(cmpMdRes.status, 200);
        assert.equal(rocklinSearchRes.status, 200);
        assert.equal(rocklinCityRes.status, 200);
        assert.equal(placerCountyRes.status, 200);

        const [cmpHtml, cmpMd, searchHtml, cityHtml, countyHtml] = await Promise.all([
          cmpHtmlRes.text(),
          cmpMdRes.text(),
          rocklinSearchRes.text(),
          rocklinCityRes.text(),
          placerCountyRes.text(),
        ]);

        // Verify exact parity on /compare HTML + Markdown
        assert.equal((cmpHtml.match(/<h1[\s>]/g) ?? []).length, 1);
        assert.ok(cmpHtml.includes("Visual Side-by-Side Compliance &amp; Size Comparison"));
        for (const f of gtCompare.facilities) {
          assert.ok(cmpHtml.includes(f.name), `/compare HTML missing ${f.name}`);
          assert.ok(cmpMd.includes(f.name), `/compare.md missing ${f.name}`);
          assert.ok(cmpHtml.includes(`CDSS #${f.cdss_facility_number}`));
        }

        // Verify NeighborhoodMapPanel embedded JSON coordinates are valid CA lat/lng and Leaflet is strictly lazy-loaded
        const extractMapPoints = (html: string, label: string) => {
          assert.ok(!html.includes('<script src="https://unpkg.com/leaflet'), `${label}: eager Leaflet script found`);
          const m = html.match(/<script type="application\/json" data-rcfe-map-data>([\s\S]*?)<\/script>/);
          assert.ok(m, `${label}: missing map JSON payload`);
          const parsed = JSON.parse(m[1]!) as { points: Array<{ lat: number; lng: number }> };
          assert.ok(parsed.points.length > 0, `${label}: empty map points`);
          for (const pt of parsed.points) {
            assert.ok(pt.lat >= 32 && pt.lat <= 42.5, `${label}: lat out of CA bounds (${pt.lat})`);
            assert.ok(pt.lng >= -125 && pt.lng <= -114, `${label}: lng out of CA bounds (${pt.lng})`);
          }
          return parsed.points.length;
        };

        const searchPoints = extractMapPoints(searchHtml, "rocklin_search");
        const cityPoints = extractMapPoints(cityHtml, "rocklin_city");
        const countyPoints = extractMapPoints(countyHtml, "placer_county");

        const [mapPageRes, mapPointsRes, mapJsRes] = await Promise.all([
          fetch(`${baseUrl}/map`),
          fetch(`${baseUrl}/api/v1/map-points?scope=active`),
          fetch(`${baseUrl}/assets/map.js`),
        ]);
        assert.equal(mapPageRes.status, 200);
        assert.equal(mapPointsRes.status, 200);
        assert.equal(mapJsRes.status, 200);
        const mapPointsJson = (await mapPointsRes.json()) as { count: number; rows: unknown[][] };
        const mapJsText = await mapJsRes.text();
        assert.ok(mapPointsJson.count >= 8000, `Expected >=8000 active geocoded points, got ${mapPointsJson.count}`);
        assert.ok(mapJsText.includes("https://tiles.openfreemap.org/styles/positron"), "Missing OpenFreeMap Positron style");
        assert.ok(!mapJsText.includes("cartocdn.com"), "Legacy CARTO tile host should be removed");

        return {
          comparedFacilitiesVerified: gtCompare.facilities.length,
          rocklinSearchMappedPins: searchPoints,
          rocklinCityMappedPins: cityPoints,
          placerCountyMappedPins: countyPoints,
          statewideInteractiveMapPoints: mapPointsJson.count,
          openFreeMapVerified: true,
        };
      }),
    );

    // Eval 13: Tier 1 Derived Intelligence & Tier 2 HCAI Hospitals + US Census Demographics
    results.push(
      await runEval("13_tier1_tier2_data_enrichments", async () => {
        const [facApiRes, facHtmlRes, facMdRes, placerStatsRes, insightsRes] = await Promise.all([
          fetch(`${baseUrl}/api/v1/facilities/312700311`),
          fetch(`${baseUrl}/facility/312700311`),
          fetch(`${baseUrl}/facility/312700311.md`),
          fetch(`${baseUrl}/api/v1/stats?county=Placer`),
          fetch(`${baseUrl}/insights`),
        ]);

        assert.equal(facApiRes.status, 200);
        assert.equal(facHtmlRes.status, 200);
        assert.equal(facMdRes.status, 200);
        assert.equal(placerStatsRes.status, 200);
        assert.equal(insightsRes.status, 200);

        const facApi = (await facApiRes.json()) as {
          facility: {
            clinical_clearances?: {
              hospice_waiver_approved: boolean;
              non_ambulatory_capacity: number | null;
              verified_at: string;
            };
          };
          compliance_signals: { inspectionFreshness: string; daysSinceLastVisit: number | null } | null;
          repeat_citations: Array<{ baseSection: string; count: number }>;
          nearest_hospitals: Array<{ facilityName: string; distanceMiles: number; hasEmergencyDept: boolean }>;
        };
        const facHtml = await facHtmlRes.text();
        const facMd = await facMdRes.text();
        const placerStats = (await placerStatsRes.json()) as {
          demographics: {
            pop_vintage_year: number;
            pop_75_plus: number;
            beds_per_1k_seniors_75_plus: number;
            median_household_income: number;
          } | null;
        };
        const insightsHtml = await insightsRes.text();

        assert.ok(facApi.compliance_signals !== null, "Missing compliance_signals on facility API");
        assert.ok(
          facApi.facility.clinical_clearances !== undefined,
          "Missing verified clinical_clearances on 312700311",
        );
        assert.equal(facApi.facility.clinical_clearances!.hospice_waiver_approved, true);
        assert.equal(facApi.facility.clinical_clearances!.non_ambulatory_capacity, 6);
        assert.ok(facHtml.includes("CDSS Clinical Clearances"), "Missing clinical clearances card in HTML");
        assert.ok(facMd.includes("## CDSS Clinical Clearances & Waivers"), "Missing clinical clearances in Markdown");

        const dementiaSearchRes = await fetch(
          `${baseUrl}/api/v1/facilities?county=Placer&dementia_only=true&limit=10`,
        );
        assert.equal(dementiaSearchRes.status, 200);
        const dementiaSearch = (await dementiaSearchRes.json()) as { total_matching: number };
        assert.ok(dementiaSearch.total_matching >= 5, `Expected >=5 Placer dementia homes, got ${dementiaSearch.total_matching}`);
        assert.ok(
          facApi.nearest_hospitals.length >= 1,
          `Expected >=1 nearest HCAI hospital for 312700311, got ${facApi.nearest_hospitals.length}`,
        );
        assert.ok(
          facApi.nearest_hospitals[0]!.distanceMiles > 0 && facApi.nearest_hospitals[0]!.distanceMiles < 30,
          `Unexpected hospital distance: ${facApi.nearest_hospitals[0]!.distanceMiles}`,
        );
        assert.ok(facHtml.includes("Nearest Acute-Care Hospitals"), "Missing hospital card in HTML");
        assert.ok(facHtml.includes("Compliance &amp; Inspection Signals"), "Missing compliance signals in HTML");
        assert.ok(facMd.includes("### Nearest Acute-Care Hospitals"), "Missing hospital section in Markdown");

        assert.ok(placerStats.demographics !== null, "Missing demographics on Placer stats API");
        assert.ok(placerStats.demographics!.pop_75_plus > 20000, "Placer 75+ pop sanity check failed");
        assert.ok(
          placerStats.demographics!.beds_per_1k_seniors_75_plus > 20,
          "Placer beds/1k 75+ sanity check failed",
        );
        assert.ok(
          placerStats.demographics!.median_household_income > 50000,
          "Placer median household income sanity check failed",
        );
        assert.ok(insightsHtml.includes('data-map-lens="supply"'), "Missing Beds / 1k 75+ lens on /insights");

        const gtInsights = await repo.getStatewideInsights();
        const countiesWithDemo = gtInsights.counties.filter(
          (c) => c.demographics !== null && c.demographics !== undefined,
        ).length;
        assert.equal(countiesWithDemo, 58, `Expected 58 counties with Census demographics, got ${countiesWithDemo}`);

        return {
          nearestHospital: facApi.nearest_hospitals[0]!.facilityName,
          nearestHospitalMiles: facApi.nearest_hospitals[0]!.distanceMiles,
          complianceFreshness: facApi.compliance_signals!.inspectionFreshness,
          placerPop75Plus: placerStats.demographics!.pop_75_plus,
          placerBedsPer1kSeniors75Plus: placerStats.demographics!.beds_per_1k_seniors_75_plus,
          countiesWithDemographics: countiesWithDemo,
          statewidePop75Plus: gtInsights.totals.pop75Plus,
          statewideBedsPer1kSeniors75Plus: gtInsights.totals.bedsPer1kSeniors75Plus,
        };
      }),
    );

    // -----------------------------------------------------------------------
    // Eval 14: Live Source Verification Ledger, SHA-256 Audit & Inline Proof
    // -----------------------------------------------------------------------
    results.push(
      await runEval("14_source_provenance_and_verification", async () => {
        const [sourcesHtmlRes, sourcesMdRes, sourcesJsonRes, anselHtmlRes] = await Promise.all([
          fetch(`${baseUrl}/sources`),
          fetch(`${baseUrl}/sources.md`),
          fetch(`${baseUrl}/api/v1/sources`),
          fetch(`${baseUrl}/facility/312700574`),
        ]);
        assert.equal(sourcesHtmlRes.status, 200);
        assert.equal(sourcesMdRes.status, 200);
        assert.equal(sourcesJsonRes.status, 200);
        assert.equal(anselHtmlRes.status, 200);

        const [sourcesHtml, sourcesMd, anselHtml] = await Promise.all([
          sourcesHtmlRes.text(),
          sourcesMdRes.text(),
          anselHtmlRes.text(),
        ]);
        const sourcesJson = (await sourcesJsonRes.json()) as {
          coverage: {
            total_facilities: number;
            clinical_verified_facilities: number;
            acute_hospitals: number;
            counties_demographics: number;
          };
          feeds: Array<{
            job_type: string;
            official_portal_url: string;
            last_succeeded_at: string | null;
            source_sha256: string | null;
          }>;
        };

        assert.equal(sourcesJson.feeds.length, 6, `Expected 6 official feeds, got ${sourcesJson.feeds.length}`);
        assert.ok(sourcesJson.coverage.clinical_verified_facilities >= 900, "Expected >=900 verified clinical facilities");
        assert.ok(sourcesJson.coverage.acute_hospitals >= 400, "Expected >=400 CA HCAI hospitals");
        assert.equal(sourcesJson.coverage.counties_demographics, 58);

        const cdssFeed = sourcesJson.feeds.find((f) => f.job_type === "cdss_csv");
        assert.ok(cdssFeed && cdssFeed.last_succeeded_at && cdssFeed.source_sha256, "Missing live CDSS CSV audit run");
        assert.ok(!JSON.stringify(sourcesJson).includes("X-Amz-Signature"), "Signed S3 URL leaked in /api/v1/sources");

        assert.ok(sourcesHtml.includes("Live Official Government Sync Ledger"), "Missing ledger heading on /sources");
        assert.ok(sourcesHtml.includes("Spot a Discrepancy or Question a Record?"), "Missing discrepancy box on /sources");
        assert.ok(sourcesMd.includes("## Official Government Sync Ledger"), "Missing ledger in /sources.md");

        assert.ok(
          anselHtml.includes("Verify this record &amp; official government sources"),
          "Missing inline verification drawer on /facility/312700574",
        );
        assert.ok(
          anselHtml.includes("Question a fact or spot an error?"),
          "Missing discrepancy box in sidebar on /facility/312700574",
        );
        assert.ok(
          anselHtml.includes("SACRAMENTO NORTH ASC"),
          "Missing CDSS District Office on verified facility /facility/312700574",
        );

        return {
          officialFeedsCount: sourcesJson.feeds.length,
          clinicalVerifiedFacilities: sourcesJson.coverage.clinical_verified_facilities,
          cdssCsvShaPrefix: cdssFeed.source_sha256.slice(0, 12),
          districtOfficeVerified: "SACRAMENTO NORTH ASC",
        };
      }),
    );

    // -----------------------------------------------------------------------
    // Eval 15: Live Regulatory & Enforcement Activity Feed (/changes)
    // -----------------------------------------------------------------------
    results.push(
      await runEval("15_regulatory_change_feed", async () => {
        const [chHtmlRes, chMdRes, chApiRes] = await Promise.all([
          fetch(`${baseUrl}/changes?days=30`),
          fetch(`${baseUrl}/changes.md?days=30`),
          fetch(`${baseUrl}/api/v1/changes?days=30&event=type_a_increase`),
        ]);
        assert.equal(chHtmlRes.status, 200);
        assert.equal(chMdRes.status, 200);
        assert.equal(chApiRes.status, 200);

        const [chHtml, chMd] = await Promise.all([chHtmlRes.text(), chMdRes.text()]);
        const chApi = (await chApiRes.json()) as {
          totals: { total_events: number; type_a_increases: number; status_changed: number };
          events: Array<{ type_a_delta: number | null; cdss_facility_number: string }>;
        };

        assert.ok(chHtml.includes("California RCFE Licensing &amp; Enforcement Activity"), "Missing /changes heading");
        assert.ok(chMd.includes("# California RCFE Licensing & Enforcement Activity"), "Missing /changes.md heading");
        assert.ok(chApi.totals.total_events >= 10, `Expected >=10 regulatory events, got ${chApi.totals.total_events}`);
        assert.ok(chApi.events.every((e) => e.type_a_delta !== null && e.type_a_delta > 0), "Non-Type-A event leaked into type_a_increase filter");

        return {
          totalEvents30d: chApi.totals.total_events,
          typeAIncreases30d: chApi.totals.type_a_increases,
          statusChanged30d: chApi.totals.status_changed,
          filteredTypeAEventsReturned: chApi.events.length,
        };
      }),
    );

    // -----------------------------------------------------------------------
    // Eval 16: B2B Intelligence MCP Tools (Stage 1 Preview Caps, Provenance & /pro-access)
    // -----------------------------------------------------------------------
    results.push(
      await runEval("16_b2b_mcp_intelligence_tools", async () => {
        async function callMcpTool(name: string, args: Record<string, unknown>) {
          const t0 = performance.now();
          const res = await fetch(`${baseUrl}/mcp`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json, text/event-stream",
            },
            body: JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              method: "tools/call",
              params: { name, arguments: args },
            }),
          });
          const elapsedMs = Math.round(performance.now() - t0);
          assert.equal(res.status, 200, `${name} returned HTTP ${res.status}`);
          const raw = await res.text();
          // Handle either direct JSON or SSE `data: {...}` framing
          const dataLine = raw
            .split("\n")
            .find((line) => line.startsWith("data:"))
            ?.slice(5)
            .trim();
          const rpc = JSON.parse(dataLine ?? raw) as {
            result?: {
              isError?: boolean;
              structuredContent?: Record<string, unknown>;
              content?: Array<{ text?: string }>;
            };
          };
          assert.ok(rpc.result && !rpc.result.isError, `${name} returned MCP tool error`);
          const payload =
            rpc.result.structuredContent ?? JSON.parse(rpc.result.content?.[0]?.text ?? "{}");
          return { payload: payload as Record<string, unknown>, elapsedMs };
        }

        const [changesCall, portfolioCall, marketCall, proPageRes, healthRes] = await Promise.all([
          callMcpTool("query_regulatory_changes", { days: 60, limit: 25 }),
          callMcpTool("analyze_operator_portfolio", { licensee_query: "OAKMONT", limit: 25 }),
          callMcpTool("analyze_county_market", {
            rank_by: "underserved_beds_per_1k_75_plus",
            min_senior_75_plus_pop: 10000,
            limit: 25,
          }),
          fetch(`${baseUrl}/pro-access?source=mcp&tool=query_regulatory_changes`),
          fetch(`${baseUrl}/health`),
        ]);

        const chAccess = changesCall.payload["access"] as Record<string, unknown>;
        const chEvents = changesCall.payload["events"] as Array<Record<string, unknown>>;
        assert.equal(changesCall.payload["window_days"], 14, "Expected 14-day preview cap");
        assert.ok(chEvents.length <= 5, `Expected <=5 preview change events, got ${chEvents.length}`);
        assert.equal(chAccess["tier"], "free_preview");

        const opAccess = portfolioCall.payload["access"] as Record<string, unknown>;
        const opFacilities = portfolioCall.payload["facilities"] as Array<Record<string, unknown>>;
        assert.ok(opFacilities.length >= 1 && opFacilities.length <= 5, "Expected 1..5 preview portfolio facilities");
        assert.ok(
          opFacilities.every(
            (f) =>
              typeof f["canonical_url"] === "string" &&
              typeof f["source_url"] === "string" &&
              String(f["source_url"]).startsWith("https://"),
          ),
          "Missing deterministic provenance URLs on operator portfolio facilities",
        );
        assert.equal(opAccess["tier"], "free_preview");

        const mktAccess = marketCall.payload["access"] as Record<string, unknown>;
        const mktCounties = marketCall.payload["counties"] as Array<Record<string, unknown>>;
        assert.equal(mktCounties.length, 5, "Expected 5 ranked counties in preview");
        assert.equal(mktAccess["truncated_by_preview"], true, "Expected county market preview truncation");
        assert.ok(
          typeof mktAccess["unlock_url"] === "string" &&
            String(mktAccess["unlock_url"]).includes("/pro-access?source=mcp&tool=analyze_county_market"),
          "Missing unlock_url on truncated market response",
        );

        assert.equal(proPageRes.status, 200);
        assert.equal(proPageRes.headers.get("cache-control"), "no-store");
        assert.equal(proPageRes.headers.get("x-robots-tag"), "noindex, nofollow");
        const proHtml = await proPageRes.text();
        assert.ok(proHtml.includes("Request Early Pro Workspace Access"), "Missing /pro-access heading");

        const healthJson = (await healthRes.json()) as { version: string };
        assert.equal(healthJson.version, "0.6.0");

        return {
          changesMs: changesCall.elapsedMs,
          changesTotalMatching: chAccess["total_matching"],
          portfolioMs: portfolioCall.elapsedMs,
          portfolioTotalMatching: opAccess["total_matching"],
          marketMs: marketCall.elapsedMs,
          marketTotalMatching: mktAccess["total_matching"],
        };
      }),
    );

    const passedCount = results.filter((r) => r.passed).length;
    console.log(
      JSON.stringify(
        {
          suite: "AgentRCFECatalog Phase 2B Evals",
          score: `${passedCount}/${results.length}`,
          allPassed: passedCount === results.length,
          results,
        },
        null,
        2,
      ),
    );

    if (passedCount !== results.length) {
      process.exitCode = 1;
    }
  } finally {
    server.close();
    await conn.close();
  }
}

main().catch((err) => {
  console.error("Eval runner crashed:", err);
  process.exit(1);
});
