import {
  serializeCanonicalFacility,
  type CanonicalFacility,
  type FacilityTypeCode,
  type NormalizedLicenseStatus,
} from "@rcfe/shared";
import { and, asc, desc, eq, inArray, lte, sql, type SQL } from "drizzle-orm";
import type { DbClient } from "./client.js";
import { citations, complaints, facilities, syncRuns } from "./schema.js";

const METERS_PER_MILE = 1609.344;

export interface FacilitySearchFilter {
  lat?: number;
  lng?: number;
  radiusMiles?: number;
  county?: string;
  city?: string;
  licenseStatus?: NormalizedLicenseStatus | "ALL";
  maxCapacity?: number;
  minCapacity?: number;
  alwOnly?: boolean;
  zeroTypeA?: boolean;
  limit?: number;
}

export interface FacilitySearchHit {
  distanceMiles: number | null;
  facility: CanonicalFacility;
}

export async function getCanonicalFacilityByNumber(
  db: DbClient,
  cdssFacilityNumber: string,
): Promise<CanonicalFacility | null> {
  const [row] = await db
    .select()
    .from(facilities)
    .where(eq(facilities.cdssFacilityNumber, cdssFacilityNumber))
    .limit(1);

  if (!row) return null;

  const [facilityCitations, facilityComplaints] = await Promise.all([
    db
      .select({ rawCode: citations.rawCode, pocDate: citations.pocDate })
      .from(citations)
      .where(eq(citations.cdssFacilityNumber, cdssFacilityNumber))
      .orderBy(asc(citations.ordinal)),
    db
      .select({
        complaintDate: complaints.complaintDate,
        substantiatedCount: complaints.substantiatedCount,
        typeACount: complaints.typeACount,
        typeBCount: complaints.typeBCount,
      })
      .from(complaints)
      .where(eq(complaints.cdssFacilityNumber, cdssFacilityNumber))
      .orderBy(desc(complaints.complaintDate)),
  ]);

  return serializeCanonicalFacility(
    {
      ...row,
      licenseStatus: row.licenseStatus as NormalizedLicenseStatus,
      facilityType: row.facilityType as FacilityTypeCode,
    },
    facilityCitations,
    facilityComplaints,
  );
}

export async function searchFacilities(
  db: DbClient,
  filter: FacilitySearchFilter,
): Promise<FacilitySearchHit[]> {
  const conditions: SQL[] = [];

  if (filter.licenseStatus && filter.licenseStatus !== "ALL") {
    conditions.push(eq(facilities.licenseStatus, filter.licenseStatus));
  }
  if (filter.county) {
    conditions.push(eq(facilities.county, filter.county.toUpperCase()));
  }
  if (filter.city) {
    conditions.push(sql`UPPER(${facilities.city}) = ${filter.city.toUpperCase()}`);
  }
  if (filter.maxCapacity !== undefined) {
    conditions.push(lte(facilities.capacity, filter.maxCapacity));
  }
  if (filter.minCapacity !== undefined) {
    conditions.push(sql`${facilities.capacity} >= ${filter.minCapacity}`);
  }
  if (filter.alwOnly) {
    conditions.push(eq(facilities.acceptsAlwMediCal, true));
  }
  if (filter.zeroTypeA) {
    conditions.push(
      sql`(${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA}) = 0`,
    );
  }

  const hasGeo =
    filter.lat !== undefined &&
    filter.lng !== undefined &&
    filter.radiusMiles !== undefined;

  const distanceExpr = hasGeo
    ? sql<number>`ST_Distance(${facilities.geom}, ST_SetSRID(ST_MakePoint(${filter.lng}, ${filter.lat}), 4326)::geography) / ${METERS_PER_MILE}`
    : sql<number | null>`NULL`;

  if (hasGeo) {
    const radiusMeters = filter.radiusMiles! * METERS_PER_MILE;
    conditions.push(
      sql`${facilities.geom} IS NOT NULL AND ST_DWithin(${facilities.geom}, ST_SetSRID(ST_MakePoint(${filter.lng}, ${filter.lat}), 4326)::geography, ${radiusMeters})`,
    );
  }

  const limit = Math.min(Math.max(filter.limit ?? 20, 1), 100);

  const rows = await db
    .select({
      row: facilities,
      distanceMiles: distanceExpr,
    })
    .from(facilities)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(hasGeo ? asc(distanceExpr) : asc(facilities.name))
    .limit(limit);

  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.row.cdssFacilityNumber);

  const [allCitations, allComplaints] = await Promise.all([
    db
      .select({
        cdssFacilityNumber: citations.cdssFacilityNumber,
        rawCode: citations.rawCode,
        pocDate: citations.pocDate,
        ordinal: citations.ordinal,
      })
      .from(citations)
      .where(inArray(citations.cdssFacilityNumber, ids))
      .orderBy(asc(citations.ordinal)),
    db
      .select({
        cdssFacilityNumber: complaints.cdssFacilityNumber,
        complaintDate: complaints.complaintDate,
        substantiatedCount: complaints.substantiatedCount,
        typeACount: complaints.typeACount,
        typeBCount: complaints.typeBCount,
      })
      .from(complaints)
      .where(inArray(complaints.cdssFacilityNumber, ids)),
  ]);

  const citationsByFacility = new Map<string, Array<{ rawCode: string; pocDate: string | null }>>();
  for (const c of allCitations) {
    const list = citationsByFacility.get(c.cdssFacilityNumber) ?? [];
    list.push({ rawCode: c.rawCode, pocDate: c.pocDate });
    citationsByFacility.set(c.cdssFacilityNumber, list);
  }

  const complaintsByFacility = new Map<
    string,
    Array<{
      complaintDate: string | null;
      substantiatedCount: number;
      typeACount: number;
      typeBCount: number;
    }>
  >();
  for (const c of allComplaints) {
    const list = complaintsByFacility.get(c.cdssFacilityNumber) ?? [];
    list.push({
      complaintDate: c.complaintDate,
      substantiatedCount: c.substantiatedCount,
      typeACount: c.typeACount,
      typeBCount: c.typeBCount,
    });
    complaintsByFacility.set(c.cdssFacilityNumber, list);
  }

  return rows.map(({ row, distanceMiles }) => ({
    distanceMiles: distanceMiles !== null ? Number(Number(distanceMiles).toFixed(2)) : null,
    facility: serializeCanonicalFacility(
      {
        ...row,
        licenseStatus: row.licenseStatus as NormalizedLicenseStatus,
        facilityType: row.facilityType as FacilityTypeCode,
      },
      citationsByFacility.get(row.cdssFacilityNumber) ?? [],
      complaintsByFacility.get(row.cdssFacilityNumber) ?? [],
    ),
  }));
}

export async function getCatalogStats(db: DbClient) {
  const [totals] = await db
    .select({
      totalFacilities: sql<number>`COUNT(*)::int`,
      licensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')::int`,
      probation: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Probation')::int`,
      pending: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Pending')::int`,
      closed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Closed')::int`,
      alwParticipants: sql<number>`COUNT(*) FILTER (WHERE ${facilities.acceptsAlwMediCal} = true)::int`,
      geocoded: sql<number>`COUNT(*) FILTER (WHERE ${facilities.geom} IS NOT NULL)::int`,
    })
    .from(facilities);

  const recentRuns = await db
    .select()
    .from(syncRuns)
    .orderBy(desc(syncRuns.startedAt))
    .limit(10);

  return { totals, recentRuns };
}
