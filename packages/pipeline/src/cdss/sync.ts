import {
  citations,
  complaints,
  facilities,
  facilityChangeEvents,
  inspections,
  syncRuns,
  type DbClient,
} from "@rcfe/db";
import { eq, inArray, sql } from "drizzle-orm";
import { fetchWithLocalCache } from "../cache.js";
import type { PipelineConfig } from "../config.js";
import { formatErrorWithCause } from "../http-safe.js";
import { parseCdssCsv, type ParsedCdssFacility } from "./parser.js";

export interface CdssSyncSummary {
  syncRunId: number;
  sourceFilename: string | null;
  sourceSha256: string;
  fromCache: boolean;
  recordsRead: number;
  recordsInserted: number;
  recordsUpdated: number;
  recordsUnchanged: number;
  changeEventsRecorded: number;
}

interface ExistingSnapshot {
  rowHash: string;
  licenseStatus: string;
  capacity: number | null;
  administrator: string | null;
  lastVisitDate: string | null;
  totalTypeA: number;
  totalTypeB: number;
  geocodedAddressHash: string | null;
  county: string | null;
}

const BATCH_SIZE = 250;

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function buildChangeEvents(
  syncRunId: number,
  prev: ExistingSnapshot | undefined,
  next: ParsedCdssFacility,
): Array<typeof facilityChangeEvents.$inferInsert> {
  const events: Array<typeof facilityChangeEvents.$inferInsert> = [];

  if (!prev) {
    events.push({
      syncRunId,
      cdssFacilityNumber: next.cdssFacilityNumber,
      eventType: "facility_added",
      fieldName: "license_status",
      oldValue: null,
      newValue: next.licenseStatus,
    });
    return events;
  }

  if (prev.licenseStatus !== next.licenseStatus) {
    events.push({
      syncRunId,
      cdssFacilityNumber: next.cdssFacilityNumber,
      eventType: "status_changed",
      fieldName: "license_status",
      oldValue: prev.licenseStatus,
      newValue: next.licenseStatus,
    });
  }
  if (prev.capacity !== next.capacity) {
    events.push({
      syncRunId,
      cdssFacilityNumber: next.cdssFacilityNumber,
      eventType: "capacity_changed",
      fieldName: "capacity",
      oldValue: prev.capacity !== null ? String(prev.capacity) : null,
      newValue: next.capacity !== null ? String(next.capacity) : null,
    });
  }
  if ((prev.administrator ?? "") !== (next.administrator ?? "")) {
    events.push({
      syncRunId,
      cdssFacilityNumber: next.cdssFacilityNumber,
      eventType: "administrator_changed",
      fieldName: "administrator",
      oldValue: prev.administrator,
      newValue: next.administrator,
    });
  }
  if (prev.lastVisitDate !== next.lastVisitDate) {
    events.push({
      syncRunId,
      cdssFacilityNumber: next.cdssFacilityNumber,
      eventType: "last_visit_changed",
      fieldName: "last_visit_date",
      oldValue: prev.lastVisitDate,
      newValue: next.lastVisitDate,
    });
  }

  const nextTypeA = next.inspectTypeA + next.otherTypeA + next.complaintTypeA;
  const nextTypeB = next.inspectTypeB + next.otherTypeB + next.complaintTypeB;
  if (prev.totalTypeA !== nextTypeA || prev.totalTypeB !== nextTypeB) {
    events.push({
      syncRunId,
      cdssFacilityNumber: next.cdssFacilityNumber,
      eventType: "citations_changed",
      fieldName: "type_a_b_citations",
      oldValue: `A:${prev.totalTypeA},B:${prev.totalTypeB}`,
      newValue: `A:${nextTypeA},B:${nextTypeB}`,
    });
  }

  return events;
}

export async function syncCdssData(
  db: DbClient,
  config: PipelineConfig,
  options: { bypassCache?: boolean } = {},
): Promise<CdssSyncSummary> {
  const [runRow] = await db
    .insert(syncRuns)
    .values({
      jobType: "cdss_csv",
      status: "running",
      sourceUrl: config.CDSS_CSV_URL,
    })
    .returning({ id: syncRuns.id });

  const syncRunId = runRow!.id;

  try {
    const fetched = await fetchWithLocalCache({
      url: config.CDSS_CSV_URL,
      cacheKey: "cdss_rcfe_latest",
      cacheDir: config.resolvedCacheDir,
      useLocalCache: config.USE_LOCAL_CACHE && !options.bypassCache,
      ttlHours: config.CACHE_TTL_HOURS,
    });

    const parsed = parseCdssCsv(fetched.content);
    const now = new Date();

    // Load lightweight snapshots of existing rows in one query
    const existingRows = await db
      .select({
        cdssFacilityNumber: facilities.cdssFacilityNumber,
        rowHash: facilities.rowHash,
        licenseStatus: facilities.licenseStatus,
        capacity: facilities.capacity,
        administrator: facilities.administrator,
        lastVisitDate: facilities.lastVisitDate,
        inspectTypeA: facilities.inspectTypeA,
        otherTypeA: facilities.otherTypeA,
        complaintTypeA: facilities.complaintTypeA,
        inspectTypeB: facilities.inspectTypeB,
        otherTypeB: facilities.otherTypeB,
        complaintTypeB: facilities.complaintTypeB,
        geocodedAddressHash: facilities.geocodedAddressHash,
        county: facilities.county,
      })
      .from(facilities);

    const existingMap = new Map<string, ExistingSnapshot>();
    for (const r of existingRows) {
      existingMap.set(r.cdssFacilityNumber, {
        rowHash: r.rowHash,
        licenseStatus: r.licenseStatus,
        capacity: r.capacity,
        administrator: r.administrator,
        lastVisitDate: r.lastVisitDate,
        totalTypeA: r.inspectTypeA + r.otherTypeA + r.complaintTypeA,
        totalTypeB: r.inspectTypeB + r.otherTypeB + r.complaintTypeB,
        geocodedAddressHash: r.geocodedAddressHash,
        county: r.county,
      });
    }

    const unchangedIds: string[] = [];
    const changedItems: ParsedCdssFacility[] = [];
    const allEvents: Array<typeof facilityChangeEvents.$inferInsert> = [];
    let recordsInserted = 0;
    let recordsUpdated = 0;

    for (const item of parsed.facilities) {
      const prev = existingMap.get(item.cdssFacilityNumber);
      if (prev && prev.rowHash === item.rowHash) {
        unchangedIds.push(item.cdssFacilityNumber);
        continue;
      }

      if (!prev) {
        recordsInserted++;
      } else {
        recordsUpdated++;
      }

      changedItems.push(item);
      // Only record change events when syncing incrementally (or always if table wasn't empty)
      if (existingMap.size > 0) {
        allEvents.push(...buildChangeEvents(syncRunId, prev, item));
      }
    }

    // Touch last_verified_at for unchanged rows in bulk chunks
    for (const chunk of chunkArray(unchangedIds, 1000)) {
      await db
        .update(facilities)
        .set({ lastVerifiedAt: now })
        .where(inArray(facilities.cdssFacilityNumber, chunk));
    }

    // Upsert changed/new facilities and refresh their child records in batches
    for (const batch of chunkArray(changedItems, BATCH_SIZE)) {
      await db.transaction(async (tx) => {
        const facilityValues = batch.map((item) => {
          const prev = existingMap.get(item.cdssFacilityNumber);
          const addressChanged =
            prev !== undefined &&
            prev.geocodedAddressHash !== null &&
            prev.geocodedAddressHash !== item.addressHash;

          return {
            cdssFacilityNumber: item.cdssFacilityNumber,
            rawFacilityType: item.rawFacilityType,
            facilityType: item.facilityType,
            name: item.name,
            licensee: item.licensee,
            administrator: item.administrator,
            phone: item.phone,
            phoneNormalized: item.phoneNormalized,
            address: item.address,
            addressNormalized: item.addressNormalized,
            city: item.city,
            // Preserve previously backfilled county if CDSS CSV left county blank
            county: item.county ?? prev?.county ?? null,
            state: item.state,
            zip: item.zip,
            regionalOffice: item.regionalOffice,
            capacity: item.capacity,
            rawLicenseStatus: item.rawLicenseStatus,
            licenseStatus: item.licenseStatus,
            licenseFirstDate: item.licenseFirstDate,
            closedDate: item.closedDate,
            lastVisitDate: item.lastVisitDate,
            geocodeStatus: addressChanged ? "pending" : undefined,
            inspectionVisits: item.inspectionVisits,
            complaintVisits: item.complaintVisits,
            otherVisits: item.otherVisits,
            totalVisits: item.totalVisits,
            inspectTypeA: item.inspectTypeA,
            inspectTypeB: item.inspectTypeB,
            otherTypeA: item.otherTypeA,
            otherTypeB: item.otherTypeB,
            complaintTypeA: item.complaintTypeA,
            complaintTypeB: item.complaintTypeB,
            totalAllegations: item.totalAllegations,
            inconclusiveAllegations: item.inconclusiveAllegations,
            substantiatedAllegations: item.substantiatedAllegations,
            unsubstantiatedAllegations: item.unsubstantiatedAllegations,
            unfoundedAllegations: item.unfoundedAllegations,
            sourceUrl: item.sourceUrl,
            rowHash: item.rowHash,
            lastVerifiedAt: now,
            updatedAt: now,
          };
        });

        await tx
          .insert(facilities)
          .values(facilityValues)
          .onConflictDoUpdate({
            target: facilities.cdssFacilityNumber,
            set: {
              rawFacilityType: sql`EXCLUDED.raw_facility_type`,
              facilityType: sql`EXCLUDED.facility_type`,
              name: sql`EXCLUDED.name`,
              licensee: sql`EXCLUDED.licensee`,
              administrator: sql`EXCLUDED.administrator`,
              phone: sql`EXCLUDED.phone`,
              phoneNormalized: sql`EXCLUDED.phone_normalized`,
              address: sql`EXCLUDED.address`,
              addressNormalized: sql`EXCLUDED.address_normalized`,
              city: sql`EXCLUDED.city`,
              county: sql`COALESCE(EXCLUDED.county, ${facilities.county})`,
              state: sql`EXCLUDED.state`,
              zip: sql`EXCLUDED.zip`,
              regionalOffice: sql`EXCLUDED.regional_office`,
              capacity: sql`EXCLUDED.capacity`,
              rawLicenseStatus: sql`EXCLUDED.raw_license_status`,
              licenseStatus: sql`EXCLUDED.license_status`,
              licenseFirstDate: sql`EXCLUDED.license_first_date`,
              closedDate: sql`EXCLUDED.closed_date`,
              lastVisitDate: sql`EXCLUDED.last_visit_date`,
              geocodeStatus: sql`CASE WHEN ${facilities.addressNormalized} IS DISTINCT FROM EXCLUDED.address_normalized OR ${facilities.zip} IS DISTINCT FROM EXCLUDED.zip THEN 'pending' ELSE ${facilities.geocodeStatus} END`,
              inspectionVisits: sql`EXCLUDED.inspection_visits`,
              complaintVisits: sql`EXCLUDED.complaint_visits`,
              otherVisits: sql`EXCLUDED.other_visits`,
              totalVisits: sql`EXCLUDED.total_visits`,
              inspectTypeA: sql`EXCLUDED.inspect_type_a`,
              inspectTypeB: sql`EXCLUDED.inspect_type_b`,
              otherTypeA: sql`EXCLUDED.other_type_a`,
              otherTypeB: sql`EXCLUDED.other_type_b`,
              complaintTypeA: sql`EXCLUDED.complaint_type_a`,
              complaintTypeB: sql`EXCLUDED.complaint_type_b`,
              totalAllegations: sql`EXCLUDED.total_allegations`,
              inconclusiveAllegations: sql`EXCLUDED.inconclusive_allegations`,
              substantiatedAllegations: sql`EXCLUDED.substantiated_allegations`,
              unsubstantiatedAllegations: sql`EXCLUDED.unsubstantiated_allegations`,
              unfoundedAllegations: sql`EXCLUDED.unfounded_allegations`,
              sourceUrl: sql`EXCLUDED.source_url`,
              rowHash: sql`EXCLUDED.row_hash`,
              lastVerifiedAt: sql`EXCLUDED.last_verified_at`,
              updatedAt: sql`EXCLUDED.updated_at`,
            },
          });

        const batchIds = batch.map((b) => b.cdssFacilityNumber);

        await tx.delete(inspections).where(inArray(inspections.cdssFacilityNumber, batchIds));
        await tx.delete(citations).where(inArray(citations.cdssFacilityNumber, batchIds));
        await tx.delete(complaints).where(inArray(complaints.cdssFacilityNumber, batchIds));

        const inspectionRows = batch.flatMap((item) =>
          item.inspections.map((insp) => ({
            cdssFacilityNumber: item.cdssFacilityNumber,
            visitDate: insp.visitDate,
            visitCategory: insp.visitCategory,
          })),
        );
        for (const chunk of chunkArray(inspectionRows, 1000)) {
          await tx.insert(inspections).values(chunk);
        }

        const citationRows = batch.flatMap((item) =>
          item.citations.map((cit) => ({
            cdssFacilityNumber: item.cdssFacilityNumber,
            ordinal: cit.ordinal,
            rawCode: cit.rawCode,
            baseSection: cit.baseSection,
            authority: cit.authority,
            pocDate: cit.pocDate,
            plainEnglishNote: cit.plainEnglishNote,
          })),
        );
        for (const chunk of chunkArray(citationRows, 1000)) {
          await tx.insert(citations).values(chunk);
        }

        const complaintRows = batch.flatMap((item) =>
          item.complaints.map((cmp) => ({
            cdssFacilityNumber: item.cdssFacilityNumber,
            ordinal: cmp.ordinal,
            complaintDate: cmp.complaintDate,
            substantiatedCount: cmp.substantiatedCount,
            inconclusiveCount: cmp.inconclusiveCount,
            unsubstantiatedCount: cmp.unsubstantiatedCount,
            unfoundedCount: cmp.unfoundedCount,
            typeACount: cmp.typeACount,
            typeBCount: cmp.typeBCount,
          })),
        );
        for (const chunk of chunkArray(complaintRows, 1000)) {
          await tx.insert(complaints).values(chunk);
        }
      });
    }

    for (const chunk of chunkArray(allEvents, 500)) {
      await db.insert(facilityChangeEvents).values(chunk);
    }

    await db
      .update(syncRuns)
      .set({
        status: "succeeded",
        sourceFilename: fetched.filename,
        sourceSha256: fetched.sha256,
        recordsRead: parsed.facilities.length,
        recordsInserted,
        recordsUpdated,
        recordsUnchanged: unchangedIds.length,
        metadata: {
          fromCache: fetched.fromCache,
          skippedRows: parsed.skippedRows,
          duplicateIdsDeduplicated: parsed.duplicateIdsDeduplicated,
          changeEventsRecorded: allEvents.length,
        },
        finishedAt: new Date(),
      })
      .where(eq(syncRuns.id, syncRunId));

    return {
      syncRunId,
      sourceFilename: fetched.filename,
      sourceSha256: fetched.sha256,
      fromCache: fetched.fromCache,
      recordsRead: parsed.facilities.length,
      recordsInserted,
      recordsUpdated,
      recordsUnchanged: unchangedIds.length,
      changeEventsRecorded: allEvents.length,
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
      .where(eq(syncRuns.id, syncRunId));
    throw err;
  }
}
