import {
  dhcsAlwRosters,
  facilities,
  facilityChangeEvents,
  syncRuns,
  type DbClient,
} from "@rcfe/db";
import { eq, inArray, notInArray, sql } from "drizzle-orm";
import { fetchWithLocalCache, sha256Hex } from "../cache.js";
import type { PipelineConfig } from "../config.js";
import { formatErrorWithCause } from "../http-safe.js";
import { parseDhcsAlwCsv } from "./parser.js";

export interface DhcsSyncSummary {
  syncRunId: number;
  sourceSha256: string;
  fromCache: boolean;
  recordsRead: number;
  matchedByAddress: number;
  matchedByPhone: number;
  unmatched: number;
  alwFlagChanges: number;
  coordinatesBackfilled: number;
}

interface CandidateFacility {
  cdssFacilityNumber: string;
  licenseStatus: string;
  acceptsAlwMediCal: boolean;
  hasGeom: boolean;
  addressNormalized: string | null;
  city: string | null;
  state: string;
  zip: string | null;
}

function statusPriority(status: string): number {
  if (status === "Licensed") return 4;
  if (status === "Probation") return 3;
  if (status === "Pending") return 2;
  return 1;
}

function pickBestCandidate(candidates: CandidateFacility[] | undefined): CandidateFacility | null {
  if (!candidates || candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0]!;
  return [...candidates].sort((a, b) => {
    const prioDiff = statusPriority(b.licenseStatus) - statusPriority(a.licenseStatus);
    if (prioDiff !== 0) return prioDiff;
    return a.cdssFacilityNumber.localeCompare(b.cdssFacilityNumber);
  })[0]!;
}

export async function syncDhcsAlwData(
  db: DbClient,
  config: PipelineConfig,
  options: { bypassCache?: boolean } = {},
): Promise<DhcsSyncSummary> {
  const [runRow] = await db
    .insert(syncRuns)
    .values({
      jobType: "dhcs_alw",
      status: "running",
      sourceUrl: config.DHCS_ALW_CSV_URL,
    })
    .returning({ id: syncRuns.id });

  const syncRunId = runRow!.id;

  try {
    const fetched = await fetchWithLocalCache({
      url: config.DHCS_ALW_CSV_URL,
      cacheKey: "dhcs_alw_latest",
      cacheDir: config.resolvedCacheDir,
      useLocalCache: config.USE_LOCAL_CACHE && !options.bypassCache,
      ttlHours: config.CACHE_TTL_HOURS,
    });

    const alwRows = parseDhcsAlwCsv(fetched.content);
    const now = new Date();

    // Load CDSS facilities to build address+zip and phone+zip lookup indexes
    const facilityRows = await db
      .select({
        cdssFacilityNumber: facilities.cdssFacilityNumber,
        licenseStatus: facilities.licenseStatus,
        acceptsAlwMediCal: facilities.acceptsAlwMediCal,
        addressNormalized: facilities.addressNormalized,
        city: facilities.city,
        state: facilities.state,
        zip: facilities.zip,
        phoneNormalized: facilities.phoneNormalized,
        lat: facilities.lat,
      })
      .from(facilities);

    const byAddressZip = new Map<string, CandidateFacility[]>();
    const byPhoneZip = new Map<string, CandidateFacility[]>();
    const facilityById = new Map<string, CandidateFacility>();

    for (const f of facilityRows) {
      const candidate: CandidateFacility = {
        cdssFacilityNumber: f.cdssFacilityNumber,
        licenseStatus: f.licenseStatus,
        acceptsAlwMediCal: f.acceptsAlwMediCal,
        hasGeom: f.lat !== null,
        addressNormalized: f.addressNormalized,
        city: f.city,
        state: f.state,
        zip: f.zip,
      };
      facilityById.set(f.cdssFacilityNumber, candidate);

      if (f.addressNormalized && f.zip) {
        const key = `${f.addressNormalized}|${f.zip}`;
        const list = byAddressZip.get(key) ?? [];
        list.push(candidate);
        byAddressZip.set(key, list);
      }
      if (f.phoneNormalized && f.zip) {
        const key = `${f.phoneNormalized}|${f.zip}`;
        const list = byPhoneZip.get(key) ?? [];
        list.push(candidate);
        byPhoneZip.set(key, list);
      }
    }

    let matchedByAddress = 0;
    let matchedByPhone = 0;
    let unmatched = 0;
    const matchedFacilityIds = new Set<string>();
    const coordsToBackfill = new Map<string, { lat: number; lng: number; addressHash: string | null }>();

    const rosterValues = alwRows.map((row) => {
      let matched: CandidateFacility | null = null;
      let matchMethod: "address_zip" | "phone_zip" | "unmatched" = "unmatched";
      let matchConfidence = "0.00";

      if (row.addressNormalized && row.zip) {
        matched = pickBestCandidate(byAddressZip.get(`${row.addressNormalized}|${row.zip}`));
        if (matched) {
          matchMethod = "address_zip";
          matchConfidence = "0.98";
          matchedByAddress++;
        }
      }

      if (!matched && row.phoneNormalized && row.zip) {
        matched = pickBestCandidate(byPhoneZip.get(`${row.phoneNormalized}|${row.zip}`));
        if (matched) {
          matchMethod = "phone_zip";
          matchConfidence = "0.85";
          matchedByPhone++;
        }
      }

      if (!matched) {
        unmatched++;
      } else {
        matchedFacilityIds.add(matched.cdssFacilityNumber);
        if (!matched.hasGeom && row.lat !== null && row.lng !== null) {
          const addrHash = matched.addressNormalized
            ? sha256Hex(
                `${matched.addressNormalized}|${(matched.city ?? "").toUpperCase()}|${matched.state.toUpperCase()}|${matched.zip ?? ""}`,
              )
            : null;
          coordsToBackfill.set(matched.cdssFacilityNumber, {
            lat: row.lat,
            lng: row.lng,
            addressHash: addrHash,
          });
        }
      }

      return {
        rosterKey: row.rosterKey,
        npiNumber: row.npiNumber,
        legalName: row.legalName,
        businessName: row.businessName,
        capacityPerPeu: row.capacityPerPeu,
        address: row.address,
        address2: row.address2,
        addressNormalized: row.addressNormalized,
        city: row.city,
        county: row.county,
        zip: row.zip,
        phone: row.phone,
        phoneNormalized: row.phoneNormalized,
        lat: row.lat,
        lng: row.lng,
        cdssFacilityNumber: matched?.cdssFacilityNumber ?? null,
        matchMethod,
        matchConfidence,
        rowHash: row.rowHash,
        isActive: true,
        lastSeenAt: now,
        updatedAt: now,
      };
    });

    // Upsert DHCS ALW roster rows in chunks
    const chunkSize = 250;
    for (let i = 0; i < rosterValues.length; i += chunkSize) {
      const chunk = rosterValues.slice(i, i + chunkSize);
      await db
        .insert(dhcsAlwRosters)
        .values(chunk)
        .onConflictDoUpdate({
          target: dhcsAlwRosters.rosterKey,
          set: {
            npiNumber: sql`EXCLUDED.npi_number`,
            legalName: sql`EXCLUDED.legal_name`,
            businessName: sql`EXCLUDED.business_name`,
            capacityPerPeu: sql`EXCLUDED.capacity_per_peu`,
            address: sql`EXCLUDED.address`,
            address2: sql`EXCLUDED.address_2`,
            addressNormalized: sql`EXCLUDED.address_normalized`,
            city: sql`EXCLUDED.city`,
            county: sql`EXCLUDED.county`,
            zip: sql`EXCLUDED.zip`,
            phone: sql`EXCLUDED.phone`,
            phoneNormalized: sql`EXCLUDED.phone_normalized`,
            lat: sql`EXCLUDED.lat`,
            lng: sql`EXCLUDED.lng`,
            cdssFacilityNumber: sql`EXCLUDED.cdss_facility_number`,
            matchMethod: sql`EXCLUDED.match_method`,
            matchConfidence: sql`EXCLUDED.match_confidence`,
            rowHash: sql`EXCLUDED.row_hash`,
            isActive: true,
            lastSeenAt: now,
            updatedAt: now,
          },
        });
    }

    const activeKeys = alwRows.map((r) => r.rosterKey);
    if (activeKeys.length > 0) {
      await db
        .update(dhcsAlwRosters)
        .set({ isActive: false, updatedAt: now })
        .where(notInArray(dhcsAlwRosters.rosterKey, activeKeys));
    }

    // Update accepts_alw_medi_cal flags and log change events
    const toEnable: string[] = [];
    const toDisable: string[] = [];

    for (const f of facilityById.values()) {
      const shouldAccept = matchedFacilityIds.has(f.cdssFacilityNumber);
      if (shouldAccept && !f.acceptsAlwMediCal) {
        toEnable.push(f.cdssFacilityNumber);
      } else if (!shouldAccept && f.acceptsAlwMediCal) {
        toDisable.push(f.cdssFacilityNumber);
      }
    }

    const changeEvents: Array<typeof facilityChangeEvents.$inferInsert> = [];

    for (let i = 0; i < toEnable.length; i += 500) {
      const batch = toEnable.slice(i, i + 500);
      await db
        .update(facilities)
        .set({ acceptsAlwMediCal: true, updatedAt: now })
        .where(inArray(facilities.cdssFacilityNumber, batch));
      for (const id of batch) {
        changeEvents.push({
          syncRunId,
          cdssFacilityNumber: id,
          eventType: "alw_changed",
          fieldName: "accepts_alw_medi_cal",
          oldValue: "false",
          newValue: "true",
        });
      }
    }

    for (let i = 0; i < toDisable.length; i += 500) {
      const batch = toDisable.slice(i, i + 500);
      await db
        .update(facilities)
        .set({ acceptsAlwMediCal: false, updatedAt: now })
        .where(inArray(facilities.cdssFacilityNumber, batch));
      for (const id of batch) {
        changeEvents.push({
          syncRunId,
          cdssFacilityNumber: id,
          eventType: "alw_changed",
          fieldName: "accepts_alw_medi_cal",
          oldValue: "true",
          newValue: "false",
        });
      }
    }

    if (changeEvents.length > 0) {
      for (let i = 0; i < changeEvents.length; i += 500) {
        await db.insert(facilityChangeEvents).values(changeEvents.slice(i, i + 500));
      }
    }

    // Backfill free DHCS coordinates into facilities that don't yet have PostGIS geometry
    for (const [facId, coords] of coordsToBackfill.entries()) {
      await db
        .update(facilities)
        .set({
          lat: coords.lat,
          lng: coords.lng,
          geom: sql`ST_SetSRID(ST_MakePoint(${coords.lng}, ${coords.lat}), 4326)::geography`,
          geocodeSource: "dhcs_alw",
          geocodeStatus: "matched",
          geocodedAddressHash: coords.addressHash,
          updatedAt: now,
        })
        .where(eq(facilities.cdssFacilityNumber, facId));
    }

    await db
      .update(syncRuns)
      .set({
        status: "succeeded",
        sourceFilename: fetched.filename,
        sourceSha256: fetched.sha256,
        recordsRead: alwRows.length,
        recordsUpdated: toEnable.length + toDisable.length,
        metadata: {
          fromCache: fetched.fromCache,
          matchedByAddress,
          matchedByPhone,
          unmatched,
          alwEnabled: toEnable.length,
          alwDisabled: toDisable.length,
          coordinatesBackfilled: coordsToBackfill.size,
        },
        finishedAt: new Date(),
      })
      .where(eq(syncRuns.id, syncRunId));

    return {
      syncRunId,
      sourceSha256: fetched.sha256,
      fromCache: fetched.fromCache,
      recordsRead: alwRows.length,
      matchedByAddress,
      matchedByPhone,
      unmatched,
      alwFlagChanges: toEnable.length + toDisable.length,
      coordinatesBackfilled: coordsToBackfill.size,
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
