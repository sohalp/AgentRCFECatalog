import { healthcareFacilities, syncRuns, type DbClient } from "@rcfe/db";
import { eq, notInArray, sql } from "drizzle-orm";
import fs from "node:fs/promises";
import path from "node:path";
import { sha256Hex } from "../cache.js";
import type { PipelineConfig } from "../config.js";
import { assertTrustedHttpsUrl, fetchTrustedText } from "../http-safe.js";
import { parseHcaiHospitalsCsv } from "./parser.js";

const HCAI_API_ALLOWED_HOSTS = new Set(["data.chhs.ca.gov"]);
// CHHS Open Data CKAN redirects CSV downloads to AWS S3 signed URLs
const HCAI_DOWNLOAD_ALLOWED_HOSTS = new Set([
  "data.chhs.ca.gov",
  "s3.amazonaws.com",
  "s3.us-west-2.amazonaws.com",
]);

export interface HcaiSyncSummary {
  syncRunId: number;
  sourceUrl: string;
  sourceSha256: string;
  fromCache: boolean;
  totalRowsRead: number;
  hospitalsActive: number;
  hospitalsWithEr: number;
  inserted: number;
  updated: number;
  unchanged: number;
  removed: number;
  skippedInvalidCoords: number;
}

async function resolveLatestHcaiCsvUrl(config: PipelineConfig): Promise<string> {
  if (config.HCAI_FACILITIES_CSV_URL) {
    return assertTrustedHttpsUrl(config.HCAI_FACILITIES_CSV_URL, HCAI_API_ALLOWED_HOSTS).toString();
  }

  const { text } = await fetchTrustedText({
    url: config.HCAI_PACKAGE_API_URL,
    allowedHosts: HCAI_API_ALLOWED_HOSTS,
    accept: "application/json",
    maxBytes: 2 * 1024 * 1024,
  });

  const parsed = JSON.parse(text) as {
    success?: boolean;
    result?: {
      resources?: Array<{ name?: string; format?: string; url?: string }>;
    };
  };

  const resources = parsed.result?.resources ?? [];
  const csvResources = resources.filter(
    (r) => typeof r.url === "string" && String(r.format ?? "").toUpperCase() === "CSV",
  );
  const preferred =
    csvResources.find((r) => /current/i.test(`${r.name ?? ""} ${r.url ?? ""}`)) ?? csvResources[0];

  if (!preferred?.url) {
    throw new Error("Could not locate Current California Healthcare Facility Listing CSV in HCAI CKAN package.");
  }

  return assertTrustedHttpsUrl(preferred.url, HCAI_API_ALLOWED_HOSTS).toString();
}

export async function syncHcaiHospitals(
  db: DbClient,
  config: PipelineConfig,
  options: { bypassCache?: boolean } = {},
): Promise<HcaiSyncSummary> {
  const [runRow] = await db
    .insert(syncRuns)
    .values({
      jobType: "hcai_hospitals",
      status: "running",
      sourceUrl: config.HCAI_FACILITIES_CSV_URL ?? config.HCAI_PACKAGE_API_URL,
    })
    .returning({ id: syncRuns.id });

  const syncRunId = runRow!.id;

  try {
    const cachePath = path.join(config.resolvedCacheDir, "hcai_hospitals_latest.csv");
    const metaPath = path.join(config.resolvedCacheDir, "hcai_hospitals_latest.meta.json");

    let csvText: string | null = null;
    let sourceUrl = config.HCAI_FACILITIES_CSV_URL ?? config.HCAI_PACKAGE_API_URL;
    let fromCache = false;

    if (config.USE_LOCAL_CACHE && !options.bypassCache) {
      try {
        const stat = await fs.stat(cachePath);
        if (Date.now() - stat.mtimeMs <= config.CACHE_TTL_HOURS * 3_600_000) {
          csvText = await fs.readFile(cachePath, "utf8");
          fromCache = true;
          try {
            const meta = JSON.parse(await fs.readFile(metaPath, "utf8")) as { sourceUrl?: string };
            if (meta.sourceUrl) sourceUrl = meta.sourceUrl;
          } catch {
            // Optional metadata
          }
        }
      } catch {
        // Cache miss
      }
    }

    if (csvText === null) {
      const csvUrl = await resolveLatestHcaiCsvUrl(config);
      const fetched = await fetchTrustedText({
        url: csvUrl,
        allowedHosts: HCAI_DOWNLOAD_ALLOWED_HOSTS,
        accept: "text/csv,text/plain,*/*",
        maxBytes: 40 * 1024 * 1024,
      });
      csvText = fetched.text;
      // Store canonical CHHS dataset URL rather than ephemeral signed S3 redirect URL
      sourceUrl = csvUrl;

      if (config.USE_LOCAL_CACHE) {
        await fs.mkdir(config.resolvedCacheDir, { recursive: true });
        await fs.writeFile(cachePath, csvText, "utf8");
        await fs.writeFile(
          metaPath,
          JSON.stringify({ sourceUrl, fetchedAt: new Date().toISOString() }, null, 2),
          "utf8",
        );
      }
    }

    const sourceSha256 = sha256Hex(csvText);
    const parsed = parseHcaiHospitalsCsv(csvText);
    if (parsed.hospitals.length < 250) {
      throw new Error(
        `Unexpectedly low California General Acute Care Hospital count (${parsed.hospitals.length}); aborting upsert to prevent data loss.`,
      );
    }

    const existingRows = await db
      .select({
        oshpdId: healthcareFacilities.oshpdId,
        rowHash: healthcareFacilities.rowHash,
      })
      .from(healthcareFacilities);
    const existingHashById = new Map(existingRows.map((r) => [r.oshpdId, r.rowHash]));

    let inserted = 0;
    let updated = 0;
    let unchanged = 0;
    const now = new Date();
    const toUpsert = [];

    for (const h of parsed.hospitals) {
      const prevHash = existingHashById.get(h.oshpdId);
      if (prevHash === h.rowHash) {
        unchanged += 1;
        continue;
      }
      if (prevHash === undefined) inserted += 1;
      else updated += 1;
      toUpsert.push(h);
    }

    // Batch upserts in chunks of 100 for Neon HTTP / Postgres safety
    for (let i = 0; i < toUpsert.length; i += 100) {
      const batch = toUpsert.slice(i, i + 100);
      await db
        .insert(healthcareFacilities)
        .values(
          batch.map((h) => ({
            oshpdId: h.oshpdId,
            facilityName: h.facilityName,
            facilityCategory: h.facilityCategory,
            facilityLevel: h.facilityLevel,
            erServiceLevel: h.erServiceLevel,
            hasEmergencyDept: h.hasEmergencyDept,
            totalBeds: h.totalBeds,
            address: h.address,
            city: h.city,
            county: h.county,
            zip: h.zip,
            lat: h.lat,
            lng: h.lng,
            geom: sql`ST_SetSRID(ST_MakePoint(${h.lng}, ${h.lat}), 4326)::geography`,
            sourceUrl,
            rowHash: h.rowHash,
            updatedAt: now,
          })),
        )
        .onConflictDoUpdate({
          target: healthcareFacilities.oshpdId,
          set: {
            facilityName: sql`excluded.facility_name`,
            facilityCategory: sql`excluded.facility_category`,
            facilityLevel: sql`excluded.facility_level`,
            erServiceLevel: sql`excluded.er_service_level`,
            hasEmergencyDept: sql`excluded.has_emergency_dept`,
            totalBeds: sql`excluded.total_beds`,
            address: sql`excluded.address`,
            city: sql`excluded.city`,
            county: sql`excluded.county`,
            zip: sql`excluded.zip`,
            lat: sql`excluded.lat`,
            lng: sql`excluded.lng`,
            geom: sql`excluded.geom`,
            sourceUrl: sql`excluded.source_url`,
            rowHash: sql`excluded.row_hash`,
            updatedAt: sql`excluded.updated_at`,
          },
        });
    }

    const activeIds = parsed.hospitals.map((h) => h.oshpdId);
    const removedIds = existingRows
      .filter((r) => !activeIds.includes(r.oshpdId))
      .map((r) => r.oshpdId);
    let removed = 0;
    if (removedIds.length > 0 && activeIds.length > 0) {
      await db.delete(healthcareFacilities).where(notInArray(healthcareFacilities.oshpdId, activeIds));
      removed = removedIds.length;
    }

    const hospitalsWithEr = parsed.hospitals.filter((h) => h.hasEmergencyDept).length;

    await db
      .update(syncRuns)
      .set({
        status: "succeeded",
        sourceUrl,
        sourceSha256,
        recordsRead: parsed.totalRowsRead,
        recordsInserted: inserted,
        recordsUpdated: updated,
        recordsUnchanged: unchanged,
        metadata: {
          hospitalsActive: parsed.hospitals.length,
          hospitalsWithEr,
          removed,
          skippedInvalidCoords: parsed.skippedInvalidCoords,
          fromCache,
        },
        finishedAt: new Date(),
      })
      .where(eq(syncRuns.id, syncRunId));

    return {
      syncRunId,
      sourceUrl,
      sourceSha256,
      fromCache,
      totalRowsRead: parsed.totalRowsRead,
      hospitalsActive: parsed.hospitals.length,
      hospitalsWithEr,
      inserted,
      updated,
      unchanged,
      removed,
      skippedInvalidCoords: parsed.skippedInvalidCoords,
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
