import { syncRuns, type DbClient } from "@rcfe/db";
import { and, desc, eq } from "drizzle-orm";
import { sendAlert } from "./alerts.js";
import {
  syncCdssClinicalClearances,
  type ClinicalSyncSummary,
} from "./cdss/clinical.js";
import { SchemaDriftError } from "./cdss/parser.js";
import { syncCdssData, type CdssSyncSummary } from "./cdss/sync.js";
import {
  syncCensusCountyDemographics,
  type CensusDemographicsSyncSummary,
} from "./census/sync.js";
import type { PipelineConfig } from "./config.js";
import { syncDhcsAlwData, type DhcsSyncSummary } from "./dhcs/sync.js";
import { geocodePendingFacilities, type GeocodeSyncSummary } from "./geocode/census.js";
import { syncHcaiHospitals, type HcaiSyncSummary } from "./hcai/sync.js";
import { formatErrorWithCause } from "./http-safe.js";

export interface DailySyncReport {
  fullRunId: number;
  cdss: CdssSyncSummary;
  dhcs: DhcsSyncSummary;
  geocode: GeocodeSyncSummary | null;
  hcai: HcaiSyncSummary | null;
  censusDemographics: CensusDemographicsSyncSummary | null;
  clinicalClearances: ClinicalSyncSummary | null;
  durationMs: number;
}

async function isJobDue(db: DbClient, jobType: string, cadenceDays: number): Promise<boolean> {
  const [last] = await db
    .select({ finishedAt: syncRuns.finishedAt })
    .from(syncRuns)
    .where(and(eq(syncRuns.jobType, jobType), eq(syncRuns.status, "succeeded")))
    .orderBy(desc(syncRuns.finishedAt))
    .limit(1);
  if (!last?.finishedAt) return true;
  const ageMs = Date.now() - last.finishedAt.getTime();
  return ageMs >= cadenceDays * 86_400_000;
}

export async function runEnrichmentSync(
  db: DbClient,
  config: PipelineConfig,
  options: { bypassCache?: boolean; force?: boolean } = {},
): Promise<{
  hcai: HcaiSyncSummary | null;
  censusDemographics: CensusDemographicsSyncSummary | null;
}> {
  const force = options.force ?? true;
  const [hcaiDue, censusDue] = force
    ? [true, true]
    : await Promise.all([
        isJobDue(db, "hcai_hospitals", 7),
        isJobDue(db, "census_demographics", 30),
      ]);

  let hcai: HcaiSyncSummary | null = null;
  let censusDemographics: CensusDemographicsSyncSummary | null = null;

  if (hcaiDue) {
    console.log("[enrich:1/2] Syncing CA HCAI General Acute Care Hospitals...");
    hcai = await syncHcaiHospitals(db, config, { bypassCache: options.bypassCache });
    console.log(
      `             HCAI complete: active=${hcai.hospitalsActive}, withER=${hcai.hospitalsWithEr}, inserted=${hcai.inserted}, updated=${hcai.updated}, unchanged=${hcai.unchanged} (cache=${hcai.fromCache})`,
    );
  }

  if (censusDue) {
    console.log("[enrich:2/2] Syncing US Census CA County Senior Demographics & SAIPE Income...");
    censusDemographics = await syncCensusCountyDemographics(db, config, {
      bypassCache: options.bypassCache,
    });
    console.log(
      `             Census complete: counties=${censusDemographics.countiesSynced}, pop75+=${censusDemographics.totalPop75Plus.toLocaleString("en-US")} (pop=${censusDemographics.popVintageYear}, income=${censusDemographics.incomeVintageYear}, cache=${censusDemographics.fromCache})`,
    );
  }

  return { hcai, censusDemographics };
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

    let hcai: HcaiSyncSummary | null = null;
    let censusDemographics: CensusDemographicsSyncSummary | null = null;
    let clinicalClearances: ClinicalSyncSummary | null = null;
    try {
      const enrichResult = await runEnrichmentSync(db, config, {
        bypassCache: options.bypassCache,
        force: false,
      });
      hcai = enrichResult.hcai;
      censusDemographics = enrichResult.censusDemographics;
    } catch (enrichErr) {
      const enrichMsg = enrichErr instanceof Error ? enrichErr.message : String(enrichErr);
      console.warn(`[enrich] Non-fatal enrichment warning: ${enrichMsg}`);
      await sendAlert(config.ALERT_WEBHOOK_URL, {
        severity: "warning",
        title: "RCFE enrichment sync (HCAI/Census) failed — core CDSS/DHCS sync succeeded",
        details: { fullRunId, error: enrichMsg },
      });
    }

    try {
      console.log("[4/4] Syncing CDSS clinical clearances (event-driven + rolling stale-TTL queue)...");
      clinicalClearances = await syncCdssClinicalClearances(db, config, {
        limit: config.CLINICAL_SYNC_BATCH_LIMIT,
      });
      console.log(
        `      Clinical clearances complete: attempted=${clinicalClearances.attempted}, succeeded=${clinicalClearances.succeeded}, changed=${clinicalClearances.changed}, dementia=${clinicalClearances.dementiaClearedCount}, hospice=${clinicalClearances.hospiceWaiverCount} (eventDriven=${clinicalClearances.eventDrivenCount}, rolling=${clinicalClearances.rollingQueueCount})`,
      );
    } catch (clinErr) {
      const clinMsg = clinErr instanceof Error ? clinErr.message : String(clinErr);
      console.warn(`[clinical] Non-fatal CDSS clinical sync warning: ${clinMsg}`);
      await sendAlert(config.ALERT_WEBHOOK_URL, {
        severity: "warning",
        title: "CDSS clinical clearance rolling sync failed — core sync succeeded",
        details: { fullRunId, error: clinMsg },
      });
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
          hcaiRunId: hcai?.syncRunId ?? null,
          censusDemographicsRunId: censusDemographics?.syncRunId ?? null,
          clinicalClearancesRunId: clinicalClearances?.syncRunId ?? null,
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

    return {
      fullRunId,
      cdss,
      dhcs,
      geocode,
      hcai,
      censusDemographics,
      clinicalClearances,
      durationMs,
    };
  } catch (err) {
    const message = formatErrorWithCause(err);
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
