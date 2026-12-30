import { countyDemographics, syncRuns, type DbClient } from "@rcfe/db";
import { eq, sql } from "drizzle-orm";
import fs from "node:fs/promises";
import path from "node:path";
import { sha256Hex } from "../cache.js";
import type { PipelineConfig } from "../config.js";
import { fetchTrustedText } from "../http-safe.js";
import {
  mergeCountyDemographics,
  parseCensusPopEstCsv,
  parseCensusSaipeIncomeTxt,
} from "./parser.js";

const CENSUS_ALLOWED_HOSTS = new Set(["www2.census.gov"]);

export interface CensusDemographicsSyncSummary {
  syncRunId: number;
  popVintageYear: number;
  incomeVintageYear: number;
  countiesSynced: number;
  totalPop75Plus: number;
  fromCache: boolean;
}

async function fetchOrReadCachedCensusFile(params: {
  url: string;
  cacheFile: string;
  config: PipelineConfig;
  bypassCache?: boolean;
}): Promise<{ text: string; fromCache: boolean }> {
  const fullPath = path.join(params.config.resolvedCacheDir, params.cacheFile);
  if (params.config.USE_LOCAL_CACHE && !params.bypassCache) {
    try {
      const stat = await fs.stat(fullPath);
      if (Date.now() - stat.mtimeMs <= params.config.CACHE_TTL_HOURS * 3_600_000) {
        return { text: await fs.readFile(fullPath, "utf8"), fromCache: true };
      }
    } catch {
      // Cache miss
    }
  }

  const fetched = await fetchTrustedText({
    url: params.url,
    allowedHosts: CENSUS_ALLOWED_HOSTS,
    accept: "text/csv,text/plain,*/*",
    maxBytes: 15 * 1024 * 1024,
  });

  if (params.config.USE_LOCAL_CACHE) {
    await fs.mkdir(params.config.resolvedCacheDir, { recursive: true });
    await fs.writeFile(fullPath, fetched.text, "utf8");
  }

  return { text: fetched.text, fromCache: false };
}

export async function syncCensusCountyDemographics(
  db: DbClient,
  config: PipelineConfig,
  options: { bypassCache?: boolean } = {},
): Promise<CensusDemographicsSyncSummary> {
  const [runRow] = await db
    .insert(syncRuns)
    .values({
      jobType: "census_demographics",
      status: "running",
      sourceUrl: config.CENSUS_POPEST_URL,
    })
    .returning({ id: syncRuns.id });

  const syncRunId = runRow!.id;

  try {
    const [popRes, saipeRes] = await Promise.all([
      fetchOrReadCachedCensusFile({
        url: config.CENSUS_POPEST_URL,
        cacheFile: "census_ca_popest_latest.csv",
        config,
        bypassCache: options.bypassCache,
      }),
      fetchOrReadCachedCensusFile({
        url: config.CENSUS_SAIPE_URL,
        cacheFile: "census_ca_saipe_latest.txt",
        config,
        bypassCache: options.bypassCache,
      }),
    ]);

    const populations = parseCensusPopEstCsv(popRes.text);
    const incomeByFips = parseCensusSaipeIncomeTxt(saipeRes.text);
    const merged = mergeCountyDemographics({
      populations,
      incomeByFips,
      popVintageYear: config.CENSUS_POPEST_YEAR,
      incomeVintageYear: config.CENSUS_SAIPE_YEAR,
    });

    const now = new Date();
    const combinedSourceUrl = `${config.CENSUS_POPEST_URL} | ${config.CENSUS_SAIPE_URL}`;
    const sourceSha256 = sha256Hex(popRes.text + "\n---\n" + saipeRes.text);

    await db
      .insert(countyDemographics)
      .values(
        merged.map((m) => ({
          county: m.county,
          countyFips: m.countyFips,
          popVintageYear: m.popVintageYear,
          incomeVintageYear: m.incomeVintageYear,
          totalPopulation: m.totalPopulation,
          pop65Plus: m.pop65Plus,
          pop75Plus: m.pop75Plus,
          pop85Plus: m.pop85Plus,
          medianAge: m.medianAge,
          medianHouseholdIncome: m.medianHouseholdIncome,
          sourceUrl: combinedSourceUrl,
          updatedAt: now,
        })),
      )
      .onConflictDoUpdate({
        target: countyDemographics.county,
        set: {
          countyFips: sql`excluded.county_fips`,
          popVintageYear: sql`excluded.pop_vintage_year`,
          incomeVintageYear: sql`excluded.income_vintage_year`,
          totalPopulation: sql`excluded.total_population`,
          pop65Plus: sql`excluded.pop_65_plus`,
          pop75Plus: sql`excluded.pop_75_plus`,
          pop85Plus: sql`excluded.pop_85_plus`,
          medianAge: sql`excluded.median_age`,
          medianHouseholdIncome: sql`excluded.median_household_income`,
          sourceUrl: sql`excluded.source_url`,
          updatedAt: sql`excluded.updated_at`,
        },
      });

    const totalPop75Plus = merged.reduce((sum, m) => sum + m.pop75Plus, 0);
    const fromCache = popRes.fromCache && saipeRes.fromCache;

    await db
      .update(syncRuns)
      .set({
        status: "succeeded",
        sourceUrl: combinedSourceUrl,
        sourceSha256,
        recordsRead: merged.length,
        recordsUpdated: merged.length,
        metadata: {
          popVintageYear: config.CENSUS_POPEST_YEAR,
          incomeVintageYear: config.CENSUS_SAIPE_YEAR,
          totalPop75Plus,
          fromCache,
        },
        finishedAt: new Date(),
      })
      .where(eq(syncRuns.id, syncRunId));

    return {
      syncRunId,
      popVintageYear: config.CENSUS_POPEST_YEAR,
      incomeVintageYear: config.CENSUS_SAIPE_YEAR,
      countiesSynced: merged.length,
      totalPop75Plus,
      fromCache,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db
      .update(syncRuns)
      .set({
        status: "failed",
        errorMessage: message,
        finishedAt: new Date(),
      })
      .where(eq(syncRuns.id, syncRunId));
    throw err;
  }
}
