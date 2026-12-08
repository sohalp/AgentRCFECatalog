import { syncRuns, type DbClient } from "@rcfe/db";
import { eq } from "drizzle-orm";
import { sendAlert } from "./alerts.js";
import { SchemaDriftError } from "./cdss/parser.js";
import { syncCdssData, type CdssSyncSummary } from "./cdss/sync.js";
import type { PipelineConfig } from "./config.js";
import { syncDhcsAlwData, type DhcsSyncSummary } from "./dhcs/sync.js";
import { geocodePendingFacilities, type GeocodeSyncSummary } from "./geocode/census.js";

export interface DailySyncReport {
  fullRunId: number;
  cdss: CdssSyncSummary;
  dhcs: DhcsSyncSummary;
  geocode: GeocodeSyncSummary | null;
  durationMs: number;
}

export async function runDailySync(
  db: DbClient,
  config: PipelineConfig,
  options: {
    skipGeocode?: boolean;
    counties?: string[] | "ALL";
    bypassCache?: boolean;
    geocodeLimit?: number;
  } = {},
): Promise<DailySyncReport> {
  const startedMs = Date.now();
  const [runRow] = await db
    .insert(syncRuns)
    .values({
      jobType: "full_daily",
      status: "running",
      metadata: {
        skipGeocode: options.skipGeocode ?? false,
        counties: options.counties ?? config.geocodeCountiesList,
      },
    })
    .returning({ id: syncRuns.id });

  const fullRunId = runRow!.id;

  try {
    console.log("[1/3] Syncing California CDSS RCFE dataset...");
    const cdss = await syncCdssData(db, config, { bypassCache: options.bypassCache });
    console.log(
      `      CDSS complete: read=${cdss.recordsRead}, inserted=${cdss.recordsInserted}, updated=${cdss.recordsUpdated}, unchanged=${cdss.recordsUnchanged}, events=${cdss.changeEventsRecorded} (cache=${cdss.fromCache})`,
    );

    console.log("[2/3] Syncing DHCS Assisted Living Waiver (ALW) roster...");
    const dhcs = await syncDhcsAlwData(db, config, { bypassCache: options.bypassCache });
    console.log(
      `      DHCS ALW complete: read=${dhcs.recordsRead}, addrMatch=${dhcs.matchedByAddress}, phoneMatch=${dhcs.matchedByPhone}, unmatched=${dhcs.unmatched}, alwChanges=${dhcs.alwFlagChanges}, coordsBackfilled=${dhcs.coordinatesBackfilled}`,
    );

    let geocode: GeocodeSyncSummary | null = null;
    if (!options.skipGeocode) {
      console.log("[3/3] Running free US Census Batch Geocoder for pending facilities...");
      geocode = await geocodePendingFacilities(db, config, {
        counties: options.counties,
        limit: options.geocodeLimit,
      });
      console.log(
        `      Geocoding complete: attempted=${geocode.attempted}, matched=${geocode.matched}, unmatched=${geocode.unmatched}, failedBatches=${geocode.failedBatches}, countiesBackfilled=${geocode.countiesBackfilled}`,
      );
    } else {
      console.log("[3/3] Skipping geocoding (--skip-geocode).");
    }

    const durationMs = Date.now() - startedMs;
    const status = geocode && geocode.failedBatches > 0 ? "partial" : "succeeded";

    await db
      .update(syncRuns)
      .set({
        status,
        recordsRead: cdss.recordsRead,
        recordsInserted: cdss.recordsInserted,
        recordsUpdated: cdss.recordsUpdated,
        recordsUnchanged: cdss.recordsUnchanged,
        recordsFailed: geocode?.failedBatches ?? 0,
        metadata: {
          cdssRunId: cdss.syncRunId,
          dhcsRunId: dhcs.syncRunId,
          geocodeRunId: geocode?.syncRunId ?? null,
          durationMs,
        },
        finishedAt: new Date(),
      })
      .where(eq(syncRuns.id, fullRunId));

    if (status === "partial") {
      await sendAlert(config.ALERT_WEBHOOK_URL, {
        severity: "warning",
        title: "Daily RCFE sync completed with partial geocoding failures",
        details: {
          fullRunId,
          cdssRead: cdss.recordsRead,
          failedGeocodeBatches: geocode?.failedBatches,
        },
      });
    }

    return { fullRunId, cdss, dhcs, geocode, durationMs };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db
      .update(syncRuns)
      .set({
        status: "failed",
        errorMessage: message,
        finishedAt: new Date(),
      })
      .where(eq(syncRuns.id, fullRunId));

    await sendAlert(config.ALERT_WEBHOOK_URL, {
      severity: "error",
      title:
        err instanceof SchemaDriftError
          ? "Upstream CSV Schema Drift Detected"
          : "Daily RCFE Sync Failed",
      details: {
        fullRunId,
        error: message,
      },
    });

    throw err;
  }
}
