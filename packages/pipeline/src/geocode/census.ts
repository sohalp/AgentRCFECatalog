import { facilities, syncRuns, type DbClient } from "@rcfe/db";
import { parse } from "csv-parse/sync";
import { and, eq, inArray, isNotNull, or, sql, type SQL } from "drizzle-orm";
import { sha256Hex } from "../cache.js";
import type { PipelineConfig } from "../config.js";

/**
 * California 3-digit County FIPS -> Uppercase County Name lookup
 * (State FIPS = "06"). Used to backfill blank CDSS County Name rows
 * directly from US Census Geocoder geography output.
 */
export const CA_COUNTY_FIPS: Readonly<Record<string, string>> = {
  "001": "ALAMEDA",
  "003": "ALPINE",
  "005": "AMADOR",
  "007": "BUTTE",
  "009": "CALAVERAS",
  "011": "COLUSA",
  "013": "CONTRA COSTA",
  "015": "DEL NORTE",
  "017": "EL DORADO",
  "019": "FRESNO",
  "021": "GLENN",
  "023": "HUMBOLDT",
  "025": "IMPERIAL",
  "027": "INYO",
  "029": "KERN",
  "031": "KINGS",
  "033": "LAKE",
  "035": "LASSEN",
  "037": "LOS ANGELES",
  "039": "MADERA",
  "041": "MARIN",
  "043": "MARIPOSA",
  "045": "MENDOCINO",
  "047": "MERCED",
  "049": "MODOC",
  "051": "MONO",
  "053": "MONTEREY",
  "055": "NAPA",
  "057": "NEVADA",
  "059": "ORANGE",
  "061": "PLACER",
  "063": "PLUMAS",
  "065": "RIVERSIDE",
  "067": "SACRAMENTO",
  "069": "SAN BENITO",
  "071": "SAN BERNARDINO",
  "073": "SAN DIEGO",
  "075": "SAN FRANCISCO",
  "077": "SAN JOAQUIN",
  "079": "SAN LUIS OBISPO",
  "081": "SAN MATEO",
  "083": "SANTA BARBARA",
  "085": "SANTA CLARA",
  "087": "SANTA CRUZ",
  "089": "SHASTA",
  "091": "SIERRA",
  "093": "SISKIYOU",
  "095": "SOLANO",
  "097": "SONOMA",
  "099": "STANISLAUS",
  "101": "SUTTER",
  "103": "TEHAMA",
  "105": "TRINITY",
  "107": "TULARE",
  "109": "TUOLUMNE",
  "111": "VENTURA",
  "113": "YOLO",
  "115": "YUBA",
};

export interface CensusGeocodeResult {
  id: string;
  matched: boolean;
  lat: number | null;
  lng: number | null;
  countyName: string | null;
}

export interface GeocodeSyncSummary {
  syncRunId: number;
  attempted: number;
  matched: number;
  unmatched: number;
  failedBatches: number;
  countiesBackfilled: number;
}

function escapeCsvCell(value: string): string {
  const cleaned = value.replace(/[\r\n]+/g, " ").trim();
  if (cleaned.includes(",") || cleaned.includes('"')) {
    return `"${cleaned.replace(/"/g, '""')}"`;
  }
  return cleaned;
}

export function buildCensusBatchCsv(
  rows: ReadonlyArray<{
    id: string;
    address: string;
    city: string | null;
    state: string;
    zip: string | null;
  }>,
): string {
  return rows
    .map((r) =>
      [
        escapeCsvCell(r.id),
        escapeCsvCell(r.address),
        escapeCsvCell(r.city ?? ""),
        escapeCsvCell(r.state || "CA"),
        escapeCsvCell(r.zip ?? ""),
      ].join(","),
    )
    .join("\n");
}

/**
 * Parses US Census `/geocoder/geographies/addressbatch` CSV response:
 * Columns:
 *   0: Unique ID
 *   1: Input Address
 *   2: Match Indicator ("Match" | "No_Match" | "Tie")
 *   3: Match Type ("Exact" | "Non_Exact")
 *   4: Matched Address
 *   5: Interpolated Longitude,Latitude ("-121.2358,38.7907")
 *   6: Tiger Line ID
 *   7: Side
 *   8: State FIPS ("06")
 *   9: County FIPS ("061")
 *   10: Tract
 *   11: Block
 */
export function parseCensusBatchResponse(csvText: string): CensusGeocodeResult[] {
  if (!csvText.trim()) return [];
  const rows = parse(csvText, {
    relax_column_count: true,
    skip_empty_lines: true,
    trim: true,
  }) as string[][];

  const results: CensusGeocodeResult[] = [];
  for (const row of rows) {
    const id = row[0]?.trim();
    if (!id) continue;

    const indicator = row[2]?.trim().toLowerCase();
    if (indicator !== "match") {
      results.push({ id, matched: false, lat: null, lng: null, countyName: null });
      continue;
    }

    const coordPair = row[5]?.trim() ?? "";
    const [lngStr, latStr] = coordPair.split(",");
    const lng = lngStr ? Number.parseFloat(lngStr) : Number.NaN;
    const lat = latStr ? Number.parseFloat(latStr) : Number.NaN;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      results.push({ id, matched: false, lat: null, lng: null, countyName: null });
      continue;
    }

    const stateFips = row[8]?.trim().padStart(2, "0");
    const countyFips = row[9]?.trim().padStart(3, "0");
    const countyName =
      stateFips === "06" && countyFips ? (CA_COUNTY_FIPS[countyFips] ?? null) : null;

    results.push({ id, matched: true, lat, lng, countyName });
  }

  return results;
}

async function postCensusBatch(
  endpointUrl: string,
  batchCsv: string,
  timeoutMs = 90_000,
): Promise<string> {
  const form = new FormData();
  form.append("benchmark", "Public_AR_Current");
  form.append("vintage", "Current_Current");
  form.append(
    "addressFile",
    new Blob([batchCsv], { type: "text/csv" }),
    "addresses.csv",
  );

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(endpointUrl, {
      method: "POST",
      body: form,
      signal: controller.signal,
      headers: {
        "User-Agent": "AgentRCFECatalog/0.1 (California RCFE Geocoder)",
      },
    });
    if (!res.ok) {
      throw new Error(`Census Geocoder returned HTTP ${res.status} ${res.statusText}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export async function geocodePendingFacilities(
  db: DbClient,
  config: PipelineConfig,
  options: {
    counties?: string[] | "ALL";
    limit?: number;
    batchSize?: number;
    retryUnmatched?: boolean;
  } = {},
): Promise<GeocodeSyncSummary> {
  const countiesFilter = options.counties ?? config.geocodeCountiesList;
  const batchSize = Math.min(Math.max(options.batchSize ?? 400, 1), 1000);

  const [runRow] = await db
    .insert(syncRuns)
    .values({
      jobType: "geocode_census",
      status: "running",
      sourceUrl: config.CENSUS_GEOCODER_URL,
      metadata: {
        counties: countiesFilter,
        batchSize,
        limit: options.limit ?? null,
      },
    })
    .returning({ id: syncRuns.id });

  const syncRunId = runRow!.id;

  let attempted = 0;
  let matched = 0;
  let unmatched = 0;
  let failedBatches = 0;
  let countiesBackfilled = 0;

  try {
    const conditions: SQL[] = [isNotNull(facilities.address)];

    if (options.retryUnmatched) {
      conditions.push(
        or(
          eq(facilities.geocodeStatus, "pending"),
          eq(facilities.geocodeStatus, "unmatched"),
        )!,
      );
    } else {
      conditions.push(eq(facilities.geocodeStatus, "pending"));
    }

    if (countiesFilter !== "ALL" && countiesFilter.length > 0) {
      // Include rows with NULL county when geocoding so Census can backfill them too
      conditions.push(
        or(
          inArray(facilities.county, countiesFilter),
          sql`${facilities.county} IS NULL`,
        )!,
      );
    }

    const baseQuery = db
      .select({
        id: facilities.cdssFacilityNumber,
        address: facilities.address,
        addressNormalized: facilities.addressNormalized,
        city: facilities.city,
        county: facilities.county,
        state: facilities.state,
        zip: facilities.zip,
      })
      .from(facilities)
      .where(and(...conditions));

    const pendingRows =
      options.limit !== undefined
        ? await baseQuery.limit(options.limit)
        : await baseQuery;

    const validRows = pendingRows.filter(
      (r): r is typeof r & { address: string } =>
        r.address !== null && r.address.trim().length > 0,
    );

    const rowById = new Map(validRows.map((r) => [r.id, r]));

    const totalBatches = Math.ceil(validRows.length / batchSize);
    for (let i = 0; i < validRows.length; i += batchSize) {
      const batchNum = Math.floor(i / batchSize) + 1;
      const chunk = validRows.slice(i, i + batchSize);
      attempted += chunk.length;
      console.log(`      Geocoding batch ${batchNum}/${totalBatches} (${chunk.length} addresses)...`);
      const csvPayload = buildCensusBatchCsv(chunk);

      let responseText: string | null = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          responseText = await postCensusBatch(config.CENSUS_GEOCODER_URL, csvPayload);
          break;
        } catch (err) {
          if (attempt === 2) {
            failedBatches++;
            console.error(
              `Census geocode batch ${Math.floor(i / batchSize) + 1} failed after retry:`,
              err,
            );
          } else {
            await new Promise((r) => setTimeout(r, 2000));
          }
        }
      }

      if (responseText === null) continue;

      const parsedResults = parseCensusBatchResponse(responseText);
      const now = new Date();

      for (const res of parsedResults) {
        const src = rowById.get(res.id);
        if (!src) continue;

        const addrHash = src.addressNormalized
          ? sha256Hex(
              `${src.addressNormalized}|${(src.city ?? "").toUpperCase()}|${src.state.toUpperCase()}|${src.zip ?? ""}`,
            )
          : null;

        if (res.matched && res.lat !== null && res.lng !== null) {
          matched++;
          const shouldBackfillCounty = src.county === null && res.countyName !== null;
          if (shouldBackfillCounty) countiesBackfilled++;

          await db
            .update(facilities)
            .set({
              lat: res.lat,
              lng: res.lng,
              geom: sql`ST_SetSRID(ST_MakePoint(${res.lng}, ${res.lat}), 4326)::geography`,
              county: shouldBackfillCounty ? res.countyName : src.county,
              geocodeSource: "census_batch",
              geocodeStatus: "matched",
              geocodedAddressHash: addrHash,
              updatedAt: now,
            })
            .where(eq(facilities.cdssFacilityNumber, res.id));
        } else {
          unmatched++;
          await db
            .update(facilities)
            .set({
              geocodeStatus: "unmatched",
              geocodedAddressHash: addrHash,
              updatedAt: now,
            })
            .where(eq(facilities.cdssFacilityNumber, res.id));
        }
      }
    }

    const status =
      failedBatches === 0
        ? "succeeded"
        : matched > 0 || unmatched > 0
          ? "partial"
          : "failed";

    await db
      .update(syncRuns)
      .set({
        status,
        recordsRead: attempted,
        recordsUpdated: matched,
        recordsUnchanged: unmatched,
        recordsFailed: failedBatches,
        metadata: {
          counties: countiesFilter,
          matched,
          unmatched,
          failedBatches,
          countiesBackfilled,
        },
        finishedAt: new Date(),
      })
      .where(eq(syncRuns.id, syncRunId));

    return {
      syncRunId,
      attempted,
      matched,
      unmatched,
      failedBatches,
      countiesBackfilled,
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
