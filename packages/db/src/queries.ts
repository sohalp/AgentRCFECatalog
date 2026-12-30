import {
  lookupRegulation,
  normalizeCounty,
  normalizeFacilityNumber,
  normalizePhone,
  normalizeZip,
  serializeCanonicalFacility,
  type CanonicalFacility,
  type FacilityTypeCode,
  type NormalizedLicenseStatus,
} from "@rcfe/shared";
import { and, asc, desc, eq, gte, inArray, lte, or, sql, type SQL } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema.js";
import {
  citations,
  complaints,
  facilities,
  facilityClaimRequests,
  inspections,
  syncRuns,
} from "./schema.js";

export type QueryDbClient = PgDatabase<PgQueryResultHKT, typeof schema>;

const METERS_PER_MILE = 1609.344;

export type FacilitySortBy =
  | "distance"
  | "cleanest_compliance"
  | "capacity_asc"
  | "capacity_desc"
  | "name";

export interface FacilitySearchFilter {
  lat?: number;
  lng?: number;
  radiusMiles?: number;
  county?: string;
  city?: string;
  zip?: string;
  query?: string;
  facilityType?: FacilityTypeCode;
  licenseStatus?: NormalizedLicenseStatus | "ALL";
  maxCapacity?: number;
  minCapacity?: number;
  alwOnly?: boolean;
  zeroTypeA?: boolean;
  maxTypeB?: number;
  sortBy?: FacilitySortBy;
  limit?: number;
  offset?: number;
}

export interface FacilitySearchHit {
  distanceMiles: number | null;
  facility: CanonicalFacility;
}

export interface ResolvedSearchCenter {
  lat: number;
  lng: number;
  resolvedFrom: "coordinates" | "zip_centroid" | "city_centroid";
  label: string;
}

export interface FacilitySearchPage {
  totalMatching: number;
  limit: number;
  offset: number;
  searchCenter: ResolvedSearchCenter | null;
  hits: FacilitySearchHit[];
}

export interface DetailedFacilityProfile {
  facility: CanonicalFacility;
  statusWarning: string | null;
  recentInspections: Array<{
    visitDate: string;
    visitCategory: string;
  }>;
  recentComplaints: Array<{
    complaintDate: string | null;
    substantiatedCount: number;
    inconclusiveCount: number;
    unsubstantiatedCount: number;
    unfoundedCount: number;
    typeACount: number;
    typeBCount: number;
  }>;
}

export interface FacilityComparisonResult {
  requestedIds: string[];
  missingIds: string[];
  facilities: CanonicalFacility[];
}

export interface CountyCatalogSummary {
  scopeCounty: string | null;
  totals: {
    totalFacilities: number;
    licensed: number;
    probation: number;
    pending: number;
    closed: number;
    smallBoardAndCareLicensed: number;
    assistedLivingLicensed: number;
    ccrcLicensed: number;
    alwParticipants: number;
    alwLicensed: number;
    geocoded: number;
  };
  lastSuccessfulSyncAt: string | null;
}

export interface CityDirectoryRow {
  city: string;
  slug: string;
  primaryCounty: string | null;
  total: number;
  licensed: number;
  smallBoardAndCareLicensed: number;
  alwLicensed: number;
}

export interface CityCatalogSummary {
  city: string;
  slug: string;
  primaryCounty: string | null;
  totals: {
    totalFacilities: number;
    licensed: number;
    probation: number;
    pending: number;
    closed: number;
    smallBoardAndCareLicensed: number;
    assistedLivingLicensed: number;
    ccrcLicensed: number;
    alwLicensed: number;
    zeroTypeALicensed: number;
    geocoded: number;
  };
  lastSuccessfulSyncAt: string | null;
}

/**
 * Resolves a lat/lng center at $0 using geocoded California facilities in our PostGIS database
 * when a caller asks for a radius around a ZIP code or city name without supplying raw coordinates.
 */
export async function resolveLocationCenter(
  db: QueryDbClient,
  params: { zip?: string; city?: string; county?: string },
): Promise<ResolvedSearchCenter | null> {
  const normZip = normalizeZip(params.zip);
  if (normZip) {
    const [row] = await db
      .select({
        lat: sql<number | null>`AVG(${facilities.lat})`,
        lng: sql<number | null>`AVG(${facilities.lng})`,
        cnt: sql<number>`COUNT(*)::int`,
      })
      .from(facilities)
      .where(and(eq(facilities.zip, normZip), sql`${facilities.geom} IS NOT NULL`));

    if (row && row.cnt > 0 && row.lat !== null && row.lng !== null) {
      return {
        lat: Number(Number(row.lat).toFixed(6)),
        lng: Number(Number(row.lng).toFixed(6)),
        resolvedFrom: "zip_centroid",
        label: `ZIP ${normZip}, CA`,
      };
    }
  }

  const cityTrim = params.city?.trim();
  if (cityTrim) {
    const cityConds: SQL[] = [
      sql`UPPER(${facilities.city}) = ${cityTrim.toUpperCase()}`,
      sql`${facilities.geom} IS NOT NULL`,
    ];
    const normCounty = normalizeCounty(params.county);
    if (normCounty) {
      cityConds.push(eq(facilities.county, normCounty));
    }

    const [row] = await db
      .select({
        lat: sql<number | null>`AVG(${facilities.lat})`,
        lng: sql<number | null>`AVG(${facilities.lng})`,
        cnt: sql<number>`COUNT(*)::int`,
      })
      .from(facilities)
      .where(and(...cityConds));

    if (row && row.cnt > 0 && row.lat !== null && row.lng !== null) {
      return {
        lat: Number(Number(row.lat).toFixed(6)),
        lng: Number(Number(row.lng).toFixed(6)),
        resolvedFrom: "city_centroid",
        label: `${cityTrim}, CA`,
      };
    }
  }

  return null;
}

const CANONICAL_FACILITY_COLUMNS = {
  cdssFacilityNumber: facilities.cdssFacilityNumber,
  name: facilities.name,
  licenseStatus: facilities.licenseStatus,
  licenseFirstDate: facilities.licenseFirstDate,
  closedDate: facilities.closedDate,
  facilityType: facilities.facilityType,
  capacity: facilities.capacity,
  acceptsAlwMediCal: facilities.acceptsAlwMediCal,
  licensee: facilities.licensee,
  administrator: facilities.administrator,
  phone: facilities.phone,
  regionalOffice: facilities.regionalOffice,
  address: facilities.address,
  city: facilities.city,
  county: facilities.county,
  state: facilities.state,
  zip: facilities.zip,
  lat: facilities.lat,
  lng: facilities.lng,
  lastVisitDate: facilities.lastVisitDate,
  totalVisits: facilities.totalVisits,
  inspectTypeA: facilities.inspectTypeA,
  inspectTypeB: facilities.inspectTypeB,
  otherTypeA: facilities.otherTypeA,
  otherTypeB: facilities.otherTypeB,
  complaintTypeA: facilities.complaintTypeA,
  complaintTypeB: facilities.complaintTypeB,
  substantiatedAllegations: facilities.substantiatedAllegations,
  inconclusiveAllegations: facilities.inconclusiveAllegations,
  unsubstantiatedAllegations: facilities.unsubstantiatedAllegations,
  lastVerifiedAt: facilities.lastVerifiedAt,
} as const;

type CanonicalFacilityDbRow = {
  [K in keyof typeof CANONICAL_FACILITY_COLUMNS]: (typeof facilities.$inferSelect)[K];
};

async function hydrateCanonicalFacilities(
  db: QueryDbClient,
  rows: Array<{ row: CanonicalFacilityDbRow; distanceMiles: number | null }>,
): Promise<FacilitySearchHit[]> {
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
      .where(
        and(
          inArray(complaints.cdssFacilityNumber, ids),
          sql`${complaints.complaintDate} >= (CURRENT_DATE - INTERVAL '3 years')`,
        ),
      ),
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

export function buildStatusWarning(status: NormalizedLicenseStatus): string | null {
  if (status === "Licensed") return null;
  if (status === "Probation") {
    return "REGULATORY WARNING: This facility is currently ON PROBATION with California CDSS. Paid referrals are blocked under H&S Code § 1569.47.";
  }
  if (status === "Closed") {
    return "REGULATORY WARNING: This facility license is CLOSED. It is not authorized to operate and paid referrals are blocked under H&S Code § 1569.47.";
  }
  if (status === "Pending") {
    return "REGULATORY WARNING: This facility license application is PENDING and not yet actively licensed. Paid referrals are blocked under H&S Code § 1569.47.";
  }
  return `REGULATORY WARNING: Facility license status is "${status}" (not actively Licensed). Paid referrals are blocked under H&S Code § 1569.47.`;
}

export async function getCanonicalFacilityByNumber(
  db: QueryDbClient,
  cdssFacilityNumber: string,
): Promise<CanonicalFacility | null> {
  const normalizedId = normalizeFacilityNumber(cdssFacilityNumber);
  const [row] = await db
    .select(CANONICAL_FACILITY_COLUMNS)
    .from(facilities)
    .where(eq(facilities.cdssFacilityNumber, normalizedId))
    .limit(1);

  if (!row) return null;

  const [hit] = await hydrateCanonicalFacilities(db, [{ row, distanceMiles: null }]);
  return hit?.facility ?? null;
}

export async function getDetailedFacilityProfile(
  db: QueryDbClient,
  cdssFacilityNumber: string,
): Promise<DetailedFacilityProfile | null> {
  const normalizedId = normalizeFacilityNumber(cdssFacilityNumber);

  // Single parallel roundtrip (4 narrow queries instead of 5 queries across 2 waterfalls with duplicate complaints fetch)
  const [facilityRows, facilityCitations, recentInspections, allRecentComplaints] = await Promise.all([
    db
      .select(CANONICAL_FACILITY_COLUMNS)
      .from(facilities)
      .where(eq(facilities.cdssFacilityNumber, normalizedId))
      .limit(1),
    db
      .select({
        rawCode: citations.rawCode,
        pocDate: citations.pocDate,
      })
      .from(citations)
      .where(eq(citations.cdssFacilityNumber, normalizedId))
      .orderBy(asc(citations.ordinal)),
    db
      .select({
        visitDate: inspections.visitDate,
        visitCategory: inspections.visitCategory,
      })
      .from(inspections)
      .where(eq(inspections.cdssFacilityNumber, normalizedId))
      .orderBy(desc(inspections.visitDate))
      .limit(25),
    db
      .select({
        complaintDate: complaints.complaintDate,
        substantiatedCount: complaints.substantiatedCount,
        inconclusiveCount: complaints.inconclusiveCount,
        unsubstantiatedCount: complaints.unsubstantiatedCount,
        unfoundedCount: complaints.unfoundedCount,
        typeACount: complaints.typeACount,
        typeBCount: complaints.typeBCount,
      })
      .from(complaints)
      .where(eq(complaints.cdssFacilityNumber, normalizedId))
      .orderBy(desc(complaints.complaintDate))
      .limit(50),
  ]);

  const row = facilityRows[0];
  if (!row) return null;

  const facility = serializeCanonicalFacility(
    {
      ...row,
      licenseStatus: row.licenseStatus as NormalizedLicenseStatus,
      facilityType: row.facilityType as FacilityTypeCode,
    },
    facilityCitations,
    allRecentComplaints,
  );

  return {
    facility,
    statusWarning: buildStatusWarning(facility.license_status),
    recentInspections,
    recentComplaints: allRecentComplaints.slice(0, 25),
  };
}

export async function compareFacilities(
  db: QueryDbClient,
  rawFacilityNumbers: ReadonlyArray<string>,
): Promise<FacilityComparisonResult> {
  const requestedIds = Array.from(
    new Set(rawFacilityNumbers.map((id) => normalizeFacilityNumber(id)).filter((id) => /^\d{9}$/.test(id))),
  ).slice(0, 5);

  if (requestedIds.length === 0) {
    return { requestedIds: [], missingIds: [], facilities: [] };
  }

  const rows = await db
    .select(CANONICAL_FACILITY_COLUMNS)
    .from(facilities)
    .where(inArray(facilities.cdssFacilityNumber, requestedIds));

  const hydrated = await hydrateCanonicalFacilities(
    db,
    rows.map((row) => ({ row, distanceMiles: null })),
  );

  const byId = new Map(hydrated.map((h) => [h.facility.cdss_facility_number, h.facility]));
  const ordered: CanonicalFacility[] = [];
  const missingIds: string[] = [];

  for (const id of requestedIds) {
    const found = byId.get(id);
    if (found) ordered.push(found);
    else missingIds.push(id);
  }

  return {
    requestedIds,
    missingIds,
    facilities: ordered,
  };
}

export async function searchFacilitiesPage(
  db: QueryDbClient,
  filter: FacilitySearchFilter,
): Promise<FacilitySearchPage> {
  const conditions: SQL[] = [];

  if (filter.licenseStatus && filter.licenseStatus !== "ALL") {
    conditions.push(eq(facilities.licenseStatus, filter.licenseStatus));
  }

  const normCounty = normalizeCounty(filter.county);
  if (normCounty) {
    conditions.push(eq(facilities.county, normCounty));
  }

  // Determine geospatial center: explicit lat/lng OR auto-resolved centroid when radiusMiles is supplied with city/zip
  let searchCenter: ResolvedSearchCenter | null = null;
  if (filter.lat !== undefined && filter.lng !== undefined && filter.radiusMiles !== undefined) {
    searchCenter = {
      lat: filter.lat,
      lng: filter.lng,
      resolvedFrom: "coordinates",
      label: `${filter.lat.toFixed(4)}, ${filter.lng.toFixed(4)}`,
    };
  } else if (filter.radiusMiles !== undefined && (filter.zip || filter.city)) {
    searchCenter = await resolveLocationCenter(db, {
      zip: filter.zip,
      city: filter.city,
      county: filter.county,
    });
  }

  // Only apply strict city/zip equality filters when NOT doing a radius search centered on that city/zip
  // (otherwise a 10-mile radius around Rocklin would wrongly exclude Roseville/Lincoln homes 2 miles away!)
  const usingCityAsRadiusOrigin = searchCenter?.resolvedFrom === "city_centroid";
  const usingZipAsRadiusOrigin = searchCenter?.resolvedFrom === "zip_centroid";

  if (filter.city && !usingCityAsRadiusOrigin) {
    conditions.push(sql`UPPER(${facilities.city}) = ${filter.city.trim().toUpperCase()}`);
  }
  const normZip = normalizeZip(filter.zip);
  if (normZip && !usingZipAsRadiusOrigin) {
    conditions.push(eq(facilities.zip, normZip));
  }

  if (filter.query && filter.query.trim().length > 0) {
    const escaped = filter.query.trim().slice(0, 120).replace(/[\\%_]/g, "\\$&");
    const pattern = `%${escaped}%`;
    conditions.push(
      or(
        sql`${facilities.name} ILIKE ${pattern} ESCAPE '\\'`,
        sql`${facilities.licensee} ILIKE ${pattern} ESCAPE '\\'`,
        sql`${facilities.address} ILIKE ${pattern} ESCAPE '\\'`,
      )!,
    );
  }

  if (filter.facilityType) {
    conditions.push(eq(facilities.facilityType, filter.facilityType));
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
  if (filter.maxTypeB !== undefined) {
    conditions.push(
      sql`(${facilities.inspectTypeB} + ${facilities.otherTypeB} + ${facilities.complaintTypeB}) <= ${filter.maxTypeB}`,
    );
  }

  const hasGeo = searchCenter !== null && filter.radiusMiles !== undefined;
  const distanceExpr = hasGeo
    ? sql<number>`ST_Distance(${facilities.geom}, ST_SetSRID(ST_MakePoint(${searchCenter!.lng}, ${searchCenter!.lat}), 4326)::geography) / ${METERS_PER_MILE}`
    : sql<number | null>`NULL`;

  if (hasGeo) {
    const radiusMeters = filter.radiusMiles! * METERS_PER_MILE;
    conditions.push(
      sql`${facilities.geom} IS NOT NULL AND ST_DWithin(${facilities.geom}, ST_SetSRID(ST_MakePoint(${searchCenter!.lng}, ${searchCenter!.lat}), 4326)::geography, ${radiusMeters})`,
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const limit = Math.min(Math.max(filter.limit ?? 10, 1), 100);
  const offset = Math.max(filter.offset ?? 0, 0);

  const sortBy: FacilitySortBy = filter.sortBy ?? (hasGeo ? "distance" : "name");

  const orderByClauses: SQL[] = (() => {
    switch (sortBy) {
      case "distance":
        return hasGeo ? [asc(distanceExpr), asc(facilities.name)] : [asc(facilities.name)];
      case "cleanest_compliance":
        return [
          sql`(${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA}) ASC`,
          sql`(${facilities.inspectTypeB} + ${facilities.otherTypeB} + ${facilities.complaintTypeB}) ASC`,
          asc(facilities.substantiatedAllegations),
          ...(hasGeo ? [asc(distanceExpr)] : [asc(facilities.name)]),
        ];
      case "capacity_asc":
        return [sql`${facilities.capacity} ASC NULLS LAST`, asc(facilities.name)];
      case "capacity_desc":
        return [sql`${facilities.capacity} DESC NULLS LAST`, asc(facilities.name)];
      case "name":
      default:
        return [asc(facilities.name)];
    }
  })();

  const [countRow, rows] = await Promise.all([
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(facilities)
      .where(whereClause),
    db
      .select({
        row: CANONICAL_FACILITY_COLUMNS,
        distanceMiles: distanceExpr,
      })
      .from(facilities)
      .where(whereClause)
      .orderBy(...orderByClauses)
      .limit(limit)
      .offset(offset),
  ]);

  const hits = await hydrateCanonicalFacilities(db, rows);

  return {
    totalMatching: countRow[0]?.total ?? 0,
    limit,
    offset,
    searchCenter,
    hits,
  };
}

export async function searchFacilities(
  db: QueryDbClient,
  filter: FacilitySearchFilter,
): Promise<FacilitySearchHit[]> {
  const page = await searchFacilitiesPage(db, filter);
  return page.hits;
}

export async function getCountyCatalogSummary(
  db: QueryDbClient,
  county?: string,
): Promise<CountyCatalogSummary> {
  const normCounty = normalizeCounty(county);
  const whereClause = normCounty ? eq(facilities.county, normCounty) : undefined;

  const [[totalsRow], [lastSync]] = await Promise.all([
    db
      .select({
        totalFacilities: sql<number>`COUNT(*)::int`,
        licensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')::int`,
        probation: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Probation')::int`,
        pending: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Pending')::int`,
        closed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Closed')::int`,
        smallBoardAndCareLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.facilityType} = 'RCFE_SMALL_BOARD_AND_CARE')::int`,
        assistedLivingLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.facilityType} = 'RCFE_ASSISTED_LIVING')::int`,
        ccrcLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.facilityType} = 'RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY')::int`,
        alwParticipants: sql<number>`COUNT(*) FILTER (WHERE ${facilities.acceptsAlwMediCal} = true)::int`,
        alwLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.acceptsAlwMediCal} = true)::int`,
        geocoded: sql<number>`COUNT(*) FILTER (WHERE ${facilities.geom} IS NOT NULL)::int`,
      })
      .from(facilities)
      .where(whereClause),
    db
      .select({ finishedAt: syncRuns.finishedAt })
      .from(syncRuns)
      .where(and(eq(syncRuns.jobType, "cdss_csv"), eq(syncRuns.status, "succeeded")))
      .orderBy(desc(syncRuns.finishedAt))
      .limit(1),
  ]);

  return {
    scopeCounty: normCounty,
    totals: totalsRow ?? {
      totalFacilities: 0,
      licensed: 0,
      probation: 0,
      pending: 0,
      closed: 0,
      smallBoardAndCareLicensed: 0,
      assistedLivingLicensed: 0,
      ccrcLicensed: 0,
      alwParticipants: 0,
      alwLicensed: 0,
      geocoded: 0,
    },
    lastSuccessfulSyncAt: lastSync?.finishedAt ? lastSync.finishedAt.toISOString() : null,
  };
}

export async function getCatalogStats(db: QueryDbClient) {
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

export async function listFacilitySitemapPage(
  db: QueryDbClient,
  pageIndex: number,
  pageSize = 2000,
): Promise<Array<{ cdssFacilityNumber: string; updatedAt: Date; licenseStatus: string }>> {
  const offset = Math.max(pageIndex, 0) * pageSize;
  const activeSortRank = sql<number>`CASE WHEN ${facilities.licenseStatus} IN ('Licensed', 'Probation', 'On Probation') THEN 0 ELSE 1 END`;
  return db
    .select({
      cdssFacilityNumber: facilities.cdssFacilityNumber,
      updatedAt: facilities.updatedAt,
      licenseStatus: facilities.licenseStatus,
    })
    .from(facilities)
    .orderBy(asc(activeSortRank), asc(facilities.cdssFacilityNumber))
    .limit(pageSize)
    .offset(offset);
}

export async function countAllFacilities(db: QueryDbClient): Promise<number> {
  const [row] = await db.select({ total: sql<number>`COUNT(*)::int` }).from(facilities);
  return row?.total ?? 0;
}

export function slugifyPlaceName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const CITY_SLUG_SQL = sql<string>`TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(${facilities.city})), '[^a-z0-9]+', '-', 'g'))`;

export async function listActiveCities(
  db: QueryDbClient,
  limit = 1000,
): Promise<CityDirectoryRow[]> {
  const rows = await db
    .select({
      slug: CITY_SLUG_SQL,
      city: sql<string>`MIN(UPPER(TRIM(${facilities.city})))`,
      primaryCounty: sql<string | null>`MODE() WITHIN GROUP (ORDER BY ${facilities.county})`,
      total: sql<number>`COUNT(*)::int`,
      licensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')::int`,
      smallBoardAndCareLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.facilityType} = 'RCFE_SMALL_BOARD_AND_CARE')::int`,
      alwLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.acceptsAlwMediCal} = true)::int`,
    })
    .from(facilities)
    .where(sql`${facilities.city} IS NOT NULL AND TRIM(${facilities.city}) <> ''`)
    .groupBy(CITY_SLUG_SQL)
    .having(sql`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed') > 0`)
    .orderBy(desc(sql`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')`), asc(CITY_SLUG_SQL))
    .limit(limit);

  return rows.filter((r) => r.slug.length > 0);
}

export async function getCityCatalogSummaryBySlug(
  db: QueryDbClient,
  rawSlug: string,
): Promise<CityCatalogSummary | null> {
  const slug = slugifyPlaceName(rawSlug);
  if (!slug) return null;

  const [[row], [lastSync]] = await Promise.all([
    db
      .select({
        city: sql<string | null>`MIN(UPPER(TRIM(${facilities.city})))`,
        primaryCounty: sql<string | null>`MODE() WITHIN GROUP (ORDER BY ${facilities.county})`,
        totalFacilities: sql<number>`COUNT(*)::int`,
        licensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')::int`,
        probation: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Probation')::int`,
        pending: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Pending')::int`,
        closed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Closed')::int`,
        smallBoardAndCareLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.facilityType} = 'RCFE_SMALL_BOARD_AND_CARE')::int`,
        assistedLivingLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.facilityType} = 'RCFE_ASSISTED_LIVING')::int`,
        ccrcLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.facilityType} = 'RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY')::int`,
        alwLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.acceptsAlwMediCal} = true)::int`,
        zeroTypeALicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND (${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA}) = 0)::int`,
        geocoded: sql<number>`COUNT(*) FILTER (WHERE ${facilities.geom} IS NOT NULL)::int`,
      })
      .from(facilities)
      .where(and(sql`${facilities.city} IS NOT NULL`, sql`${CITY_SLUG_SQL} = ${slug}`)),
    db
      .select({ finishedAt: syncRuns.finishedAt })
      .from(syncRuns)
      .where(and(eq(syncRuns.jobType, "cdss_csv"), eq(syncRuns.status, "succeeded")))
      .orderBy(desc(syncRuns.finishedAt))
      .limit(1),
  ]);

  if (!row || !row.city || row.totalFacilities === 0) {
    return null;
  }

  return {
    city: row.city,
    slug,
    primaryCounty: row.primaryCounty,
    totals: {
      totalFacilities: row.totalFacilities,
      licensed: row.licensed,
      probation: row.probation,
      pending: row.pending,
      closed: row.closed,
      smallBoardAndCareLicensed: row.smallBoardAndCareLicensed,
      assistedLivingLicensed: row.assistedLivingLicensed,
      ccrcLicensed: row.ccrcLicensed,
      alwLicensed: row.alwLicensed,
      zeroTypeALicensed: row.zeroTypeALicensed,
      geocoded: row.geocoded,
    },
    lastSuccessfulSyncAt: lastSync?.finishedAt ? lastSync.finishedAt.toISOString() : null,
  };
}

export interface SizeTierMetric {
  key: "small" | "mid" | "large" | "unspecified";
  label: string;
  rangeLabel: string;
  facilities: number;
  beds: number;
  facilitySharePct: number;
  bedSharePct: number;
}

export interface TopCitationMetric {
  baseSection: string;
  authority: "Title 22 CCR" | "CA Health & Safety Code";
  title: string;
  summary: string;
  citationCount: number;
  facilitiesCited: number;
}

export interface CountyInsightRow {
  county: string;
  slug: string;
  total: number;
  licensed: number;
  licensedBeds: number;
  alwLicensed: number;
  zeroTypeALicensed: number;
  smallBoardAndCareLicensed: number;
}

export interface StatewideInsightsSnapshot {
  totals: {
    licensed: number;
    licensedBeds: number;
    alwLicensed: number;
    zeroTypeALicensed: number;
    oneToTwoTypeALicensed: number;
    threePlusTypeALicensed: number;
    countiesWithLicensed: number;
    countiesWithAlw: number;
    totalCitationsRecorded: number;
  };
  sizeTiers: SizeTierMetric[];
  topCitations: TopCitationMetric[];
  counties: CountyInsightRow[];
  lastSuccessfulSyncAt: string | null;
}

function roundPct(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Number(((part / whole) * 100).toFixed(1));
}

export async function getStatewideInsights(db: QueryDbClient): Promise<StatewideInsightsSnapshot> {
  const [[facAgg], countyRows, topCitationRows, [citationTotalRow], [lastSync]] = await Promise.all([
    db
      .select({
        licensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')::int`,
        licensedBeds: sql<number>`COALESCE(SUM(${facilities.capacity}) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.capacity} > 0), 0)::int`,
        alwLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.acceptsAlwMediCal} = true)::int`,
        smallFacilities: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.capacity} BETWEEN 1 AND 6)::int`,
        smallBeds: sql<number>`COALESCE(SUM(${facilities.capacity}) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.capacity} BETWEEN 1 AND 6), 0)::int`,
        midFacilities: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.capacity} BETWEEN 7 AND 49)::int`,
        midBeds: sql<number>`COALESCE(SUM(${facilities.capacity}) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.capacity} BETWEEN 7 AND 49), 0)::int`,
        largeFacilities: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.capacity} >= 50)::int`,
        largeBeds: sql<number>`COALESCE(SUM(${facilities.capacity}) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.capacity} >= 50), 0)::int`,
        unspecifiedFacilities: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND (${facilities.capacity} IS NULL OR ${facilities.capacity} <= 0))::int`,
        zeroTypeALicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND (${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA}) = 0)::int`,
        oneToTwoTypeALicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND (${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA}) BETWEEN 1 AND 2)::int`,
        threePlusTypeALicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND (${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA}) >= 3)::int`,
      })
      .from(facilities),
    db
      .select({
        county: sql<string>`UPPER(TRIM(${facilities.county}))`,
        total: sql<number>`COUNT(*)::int`,
        licensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')::int`,
        licensedBeds: sql<number>`COALESCE(SUM(${facilities.capacity}) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.capacity} > 0), 0)::int`,
        alwLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.acceptsAlwMediCal} = true)::int`,
        zeroTypeALicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND (${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA}) = 0)::int`,
        smallBoardAndCareLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.facilityType} = 'RCFE_SMALL_BOARD_AND_CARE')::int`,
      })
      .from(facilities)
      .where(sql`${facilities.county} IS NOT NULL AND UPPER(TRIM(${facilities.county})) <> 'OUT-OF-STATE'`)
      .groupBy(sql`UPPER(TRIM(${facilities.county}))`)
      .orderBy(desc(sql`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')`)),
    db
      .select({
        baseSection: citations.baseSection,
        citationCount: sql<number>`COUNT(*)::int`,
        facilitiesCited: sql<number>`COUNT(DISTINCT ${citations.cdssFacilityNumber})::int`,
      })
      .from(citations)
      .where(sql`TRIM(${citations.baseSection}) <> ''`)
      .groupBy(citations.baseSection)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(10),
    db
      .select({
        totalCitations: sql<number>`COUNT(*)::int`,
      })
      .from(citations),
    db
      .select({ finishedAt: syncRuns.finishedAt })
      .from(syncRuns)
      .where(and(eq(syncRuns.jobType, "cdss_csv"), eq(syncRuns.status, "succeeded")))
      .orderBy(desc(syncRuns.finishedAt))
      .limit(1),
  ]);

  const licensed = facAgg?.licensed ?? 0;
  const licensedBeds = facAgg?.licensedBeds ?? 0;

  const sizeTiers: SizeTierMetric[] = [
    {
      key: "small",
      label: "Small Board & Care Homes",
      rangeLabel: "1–6 beds",
      facilities: facAgg?.smallFacilities ?? 0,
      beds: facAgg?.smallBeds ?? 0,
      facilitySharePct: roundPct(facAgg?.smallFacilities ?? 0, licensed),
      bedSharePct: roundPct(facAgg?.smallBeds ?? 0, licensedBeds),
    },
    {
      key: "mid",
      label: "Mid-Size Assisted Living",
      rangeLabel: "7–49 beds",
      facilities: facAgg?.midFacilities ?? 0,
      beds: facAgg?.midBeds ?? 0,
      facilitySharePct: roundPct(facAgg?.midFacilities ?? 0, licensed),
      bedSharePct: roundPct(facAgg?.midBeds ?? 0, licensedBeds),
    },
    {
      key: "large",
      label: "Large Senior Communities",
      rangeLabel: "50+ beds",
      facilities: facAgg?.largeFacilities ?? 0,
      beds: facAgg?.largeBeds ?? 0,
      facilitySharePct: roundPct(facAgg?.largeFacilities ?? 0, licensed),
      bedSharePct: roundPct(facAgg?.largeBeds ?? 0, licensedBeds),
    },
  ];

  if ((facAgg?.unspecifiedFacilities ?? 0) > 0) {
    sizeTiers.push({
      key: "unspecified",
      label: "Capacity Unspecified",
      rangeLabel: "Not listed",
      facilities: facAgg?.unspecifiedFacilities ?? 0,
      beds: 0,
      facilitySharePct: roundPct(facAgg?.unspecifiedFacilities ?? 0, licensed),
      bedSharePct: 0,
    });
  }

  const counties: CountyInsightRow[] = countyRows.map((r) => ({
    county: r.county,
    slug: r.county.toLowerCase().replace(/\s+/g, "-"),
    total: r.total,
    licensed: r.licensed,
    licensedBeds: r.licensedBeds,
    alwLicensed: r.alwLicensed,
    zeroTypeALicensed: r.zeroTypeALicensed,
    smallBoardAndCareLicensed: r.smallBoardAndCareLicensed,
  }));

  const topCitations: TopCitationMetric[] = topCitationRows.map((r) => {
    const def = lookupRegulation(r.baseSection);
    return {
      baseSection: def.code,
      authority: def.authority,
      title: def.title,
      summary: def.summary,
      citationCount: r.citationCount,
      facilitiesCited: r.facilitiesCited,
    };
  });

  return {
    totals: {
      licensed,
      licensedBeds,
      alwLicensed: facAgg?.alwLicensed ?? 0,
      zeroTypeALicensed: facAgg?.zeroTypeALicensed ?? 0,
      oneToTwoTypeALicensed: facAgg?.oneToTwoTypeALicensed ?? 0,
      threePlusTypeALicensed: facAgg?.threePlusTypeALicensed ?? 0,
      countiesWithLicensed: counties.filter((c) => c.licensed > 0).length,
      countiesWithAlw: counties.filter((c) => c.alwLicensed > 0).length,
      totalCitationsRecorded: citationTotalRow?.totalCitations ?? 0,
    },
    sizeTiers,
    topCitations,
    counties,
    lastSuccessfulSyncAt: lastSync?.finishedAt ? lastSync.finishedAt.toISOString() : null,
  };
}

export type FacilitySizeCohort = "small" | "large";

export interface PeerBenchmarkStats {
  scopeLabel: string;
  scopeType: "county" | "statewide";
  sizeCohort: FacilitySizeCohort;
  peerCount: number;
  zeroTypeACount: number;
  zeroTypeAPct: number;
  medianTypeA: number;
  p75TypeA: number;
  avgTypeA: number;
  medianTypeB: number;
  p75TypeB: number;
  avgTypeB: number;
  medianSubstantiated: number;
  p75Substantiated: number;
  avgSubstantiated: number;
}

export interface PeerBenchmarkTable {
  byCountyAndCohort: Record<string, PeerBenchmarkStats>;
  statewide: Record<FacilitySizeCohort, PeerBenchmarkStats>;
}

function formatCountyTitle(upper: string): string {
  return upper
    .trim()
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

function cohortDisplayName(cohort: FacilitySizeCohort): string {
  return cohort === "small" ? "Small Homes (1–6 Beds)" : "Assisted Living (7+ Beds)";
}

function makeEmptyBenchmark(
  scopeType: "county" | "statewide",
  scopeName: string,
  cohort: FacilitySizeCohort,
): PeerBenchmarkStats {
  return {
    scopeLabel: `${scopeName} · ${cohortDisplayName(cohort)}`,
    scopeType,
    sizeCohort: cohort,
    peerCount: 0,
    zeroTypeACount: 0,
    zeroTypeAPct: 0,
    medianTypeA: 0,
    p75TypeA: 0,
    avgTypeA: 0,
    medianTypeB: 0,
    p75TypeB: 0,
    avgTypeB: 0,
    medianSubstantiated: 0,
    p75Substantiated: 0,
    avgSubstantiated: 0,
  };
}

/**
 * Single-pass GROUPING SETS query computing county + statewide peer compliance
 * benchmarks split by size tier (1–6 beds vs. 7+ beds) across actively licensed RCFEs.
 * Returns ~95 compact rows suitable for 15-minute in-isolate caching.
 */
export async function getPeerBenchmarkTable(db: QueryDbClient): Promise<PeerBenchmarkTable> {
  const res = await db.execute(sql`
    WITH licensed AS (
      SELECT
        UPPER(TRIM(county)) AS county_name,
        CASE
          WHEN capacity IS NOT NULL AND capacity > 0 THEN
            CASE WHEN capacity <= 6 THEN 'small' ELSE 'large' END
          WHEN facility_type = 'RCFE_SMALL_BOARD_AND_CARE' THEN 'small'
          ELSE 'large'
        END AS size_cohort,
        (inspect_type_a + other_type_a + complaint_type_a) AS type_a,
        (inspect_type_b + other_type_b + complaint_type_b) AS type_b,
        substantiated_allegations AS sub_comp
      FROM facilities
      WHERE license_status = 'Licensed'
        AND county IS NOT NULL
        AND UPPER(TRIM(county)) <> 'OUT-OF-STATE'
    )
    SELECT
      county_name,
      size_cohort,
      COUNT(*)::int AS peer_count,
      COUNT(*) FILTER (WHERE type_a = 0)::int AS zero_type_a_count,
      ROUND(COALESCE(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY type_a), 0)::numeric, 1)::float8 AS med_type_a,
      ROUND(COALESCE(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY type_a), 0)::numeric, 1)::float8 AS p75_type_a,
      ROUND(COALESCE(AVG(type_a), 0)::numeric, 2)::float8 AS avg_type_a,
      ROUND(COALESCE(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY type_b), 0)::numeric, 1)::float8 AS med_type_b,
      ROUND(COALESCE(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY type_b), 0)::numeric, 1)::float8 AS p75_type_b,
      ROUND(COALESCE(AVG(type_b), 0)::numeric, 2)::float8 AS avg_type_b,
      ROUND(COALESCE(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY sub_comp), 0)::numeric, 1)::float8 AS med_sub,
      ROUND(COALESCE(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY sub_comp), 0)::numeric, 1)::float8 AS p75_sub,
      ROUND(COALESCE(AVG(sub_comp), 0)::numeric, 2)::float8 AS avg_sub
    FROM licensed
    GROUP BY GROUPING SETS ((county_name, size_cohort), (size_cohort))
  `);

  const byCountyAndCohort: Record<string, PeerBenchmarkStats> = {};
  const statewide: Record<FacilitySizeCohort, PeerBenchmarkStats> = {
    small: makeEmptyBenchmark("statewide", "California Statewide", "small"),
    large: makeEmptyBenchmark("statewide", "California Statewide", "large"),
  };

  const rows: Array<Record<string, unknown>> = Array.isArray(res)
    ? (res as Array<Record<string, unknown>>)
    : ((res as { rows?: Array<Record<string, unknown>> }).rows ?? []);

  for (const raw of rows) {
    const cohort = raw.size_cohort === "small" ? "small" : "large";
    const countyName = typeof raw.county_name === "string" && raw.county_name.trim() ? raw.county_name.trim() : null;
    const peerCount = Number(raw.peer_count ?? 0);
    const zeroTypeACount = Number(raw.zero_type_a_count ?? 0);

    const stats: PeerBenchmarkStats = {
      scopeLabel: countyName
        ? `${formatCountyTitle(countyName)} County · ${cohortDisplayName(cohort)}`
        : `California Statewide · ${cohortDisplayName(cohort)}`,
      scopeType: countyName ? "county" : "statewide",
      sizeCohort: cohort,
      peerCount,
      zeroTypeACount,
      zeroTypeAPct: roundPct(zeroTypeACount, peerCount),
      medianTypeA: Number(raw.med_type_a ?? 0),
      p75TypeA: Number(raw.p75_type_a ?? 0),
      avgTypeA: Number(raw.avg_type_a ?? 0),
      medianTypeB: Number(raw.med_type_b ?? 0),
      p75TypeB: Number(raw.p75_type_b ?? 0),
      avgTypeB: Number(raw.avg_type_b ?? 0),
      medianSubstantiated: Number(raw.med_sub ?? 0),
      p75Substantiated: Number(raw.p75_sub ?? 0),
      avgSubstantiated: Number(raw.avg_sub ?? 0),
    };

    if (countyName) {
      byCountyAndCohort[`${countyName}:${cohort}`] = stats;
    } else {
      statewide[cohort] = stats;
    }
  }

  return { byCountyAndCohort, statewide };
}

export function resolveFacilityPeerBenchmark(
  table: PeerBenchmarkTable,
  county: string | null,
  capacity: number | null,
  facilityType: string,
  minCountyPeers = 5,
): PeerBenchmarkStats {
  const cohort: FacilitySizeCohort =
    capacity !== null && capacity > 0
      ? capacity <= 6
        ? "small"
        : "large"
      : facilityType === "RCFE_SMALL_BOARD_AND_CARE"
        ? "small"
        : "large";

  if (county) {
    const key = `${county.trim().toUpperCase()}:${cohort}`;
    const countyStats = table.byCountyAndCohort[key];
    if (countyStats && countyStats.peerCount >= minCountyPeers) {
      return countyStats;
    }
  }

  return table.statewide[cohort];
}

export type ClaimSubmitterRole =
  | "owner"
  | "administrator"
  | "marketing_admissions"
  | "authorized_representative";

export interface CreateFacilityClaimInput {
  cdssFacilityNumber: string;
  contactName: string;
  role: ClaimSubmitterRole;
  email: string;
  phone: string;
  openBeds: number | null;
  monthlyRateRange: string | null;
  notes: string | null;
  submitterIpHash: string | null;
  userAgent: string | null;
}

export type CreateFacilityClaimResult =
  | { status: "created"; id: number; phoneMatchesCdss: boolean }
  | { status: "duplicate"; id: number; phoneMatchesCdss: boolean }
  | { status: "rate_limited" }
  | { status: "not_found" };

export async function createFacilityClaimRequest(
  db: QueryDbClient,
  input: CreateFacilityClaimInput,
): Promise<CreateFacilityClaimResult> {
  const facilityId = normalizeFacilityNumber(input.cdssFacilityNumber);
  const [fac] = await db
    .select({
      cdssFacilityNumber: facilities.cdssFacilityNumber,
      phoneNormalized: facilities.phoneNormalized,
    })
    .from(facilities)
    .where(eq(facilities.cdssFacilityNumber, facilityId))
    .limit(1);

  if (!fac) {
    return { status: "not_found" };
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  if (input.submitterIpHash) {
    const [ipCountRow] = await db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(facilityClaimRequests)
      .where(
        and(
          eq(facilityClaimRequests.submitterIpHash, input.submitterIpHash),
          gte(facilityClaimRequests.createdAt, since),
        ),
      );
    if ((ipCountRow?.total ?? 0) >= 5) {
      return { status: "rate_limited" };
    }
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const [existing] = await db
    .select({
      id: facilityClaimRequests.id,
      phoneMatchesCdss: facilityClaimRequests.phoneMatchesCdss,
    })
    .from(facilityClaimRequests)
    .where(
      and(
        eq(facilityClaimRequests.cdssFacilityNumber, facilityId),
        sql`LOWER(${facilityClaimRequests.email}) = ${normalizedEmail}`,
        eq(facilityClaimRequests.verificationStatus, "pending_verification"),
        gte(facilityClaimRequests.createdAt, since),
      ),
    )
    .orderBy(desc(facilityClaimRequests.createdAt))
    .limit(1);

  if (existing) {
    return {
      status: "duplicate",
      id: existing.id,
      phoneMatchesCdss: existing.phoneMatchesCdss,
    };
  }

  const submittedPhoneNorm = normalizePhone(input.phone);
  const phoneMatchesCdss = Boolean(
    submittedPhoneNorm && fac.phoneNormalized && submittedPhoneNorm === fac.phoneNormalized,
  );

  const [inserted] = await db
    .insert(facilityClaimRequests)
    .values({
      cdssFacilityNumber: facilityId,
      contactName: input.contactName.trim().slice(0, 120),
      role: input.role,
      email: normalizedEmail.slice(0, 160),
      phone: input.phone.trim().slice(0, 32),
      phoneMatchesCdss,
      openBeds: input.openBeds,
      monthlyRateRange: input.monthlyRateRange ? input.monthlyRateRange.trim().slice(0, 80) : null,
      notes: input.notes ? input.notes.trim().slice(0, 1000) : null,
      verificationStatus: "pending_verification",
      submitterIpHash: input.submitterIpHash,
      userAgent: input.userAgent ? input.userAgent.trim().slice(0, 256) : null,
    })
    .returning({ id: facilityClaimRequests.id });

  return {
    status: "created",
    id: inserted!.id,
    phoneMatchesCdss,
  };
}

export interface MapPointRecord {
  id: string;
  name: string;
  lat: number;
  lng: number;
  capacity: number | null;
  facilityType: FacilityTypeCode;
  licenseStatus: NormalizedLicenseStatus;
  alw: boolean;
  typeA: number;
  typeB: number;
  city: string | null;
  county: string | null;
  address: string | null;
  zip: string | null;
  phone: string | null;
  distanceMiles?: number | null;
}

export interface MapPointsQueryOptions {
  scope?: "active" | "all";
  county?: string;
  city?: string;
  limit?: number;
}

/**
 * Lightweight geospatial query returning only map-pin fields (no citation/complaint joins)
 * for edge-cached /api/v1/map-points and the interactive /map explorer.
 */
export async function listGeocodedMapPoints(
  db: QueryDbClient,
  options: MapPointsQueryOptions = {},
): Promise<MapPointRecord[]> {
  const conditions: SQL[] = [
    sql`${facilities.lat} IS NOT NULL`,
    sql`${facilities.lng} IS NOT NULL`,
    sql`${facilities.lat} BETWEEN 32.0 AND 42.5`,
    sql`${facilities.lng} BETWEEN -125.0 AND -113.5`,
  ];

  const scope = options.scope ?? "active";
  if (scope === "active") {
    conditions.push(inArray(facilities.licenseStatus, ["Licensed", "Probation"]));
  }

  const normCounty = normalizeCounty(options.county);
  if (normCounty) {
    conditions.push(eq(facilities.county, normCounty));
  }

  if (options.city && options.city.trim().length > 0) {
    conditions.push(sql`UPPER(${facilities.city}) = ${options.city.trim().toUpperCase()}`);
  }

  const limit = Math.min(Math.max(options.limit ?? 15000, 1), 20000);

  const rows = await db
    .select({
      id: facilities.cdssFacilityNumber,
      name: facilities.name,
      lat: facilities.lat,
      lng: facilities.lng,
      capacity: facilities.capacity,
      facilityType: facilities.facilityType,
      licenseStatus: facilities.licenseStatus,
      alw: facilities.acceptsAlwMediCal,
      typeA: sql<number>`(${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA})::int`,
      typeB: sql<number>`(${facilities.inspectTypeB} + ${facilities.otherTypeB} + ${facilities.complaintTypeB})::int`,
      city: facilities.city,
      county: facilities.county,
      address: facilities.address,
      zip: facilities.zip,
      phone: facilities.phone,
    })
    .from(facilities)
    .where(and(...conditions))
    .orderBy(asc(facilities.name))
    .limit(limit);

  return rows
    .filter((r) => r.lat !== null && r.lng !== null)
    .map((r) => ({
      id: r.id,
      name: r.name,
      lat: Number(Number(r.lat).toFixed(5)),
      lng: Number(Number(r.lng).toFixed(5)),
      capacity: r.capacity,
      facilityType: r.facilityType as FacilityTypeCode,
      licenseStatus: r.licenseStatus as NormalizedLicenseStatus,
      alw: r.alw,
      typeA: Number(r.typeA ?? 0),
      typeB: Number(r.typeB ?? 0),
      city: r.city,
      county: r.county,
      address: r.address,
      zip: r.zip,
      phone: r.phone,
    }));
}

/**
 * Returns nearby actively licensed/probation facilities within radiusMiles of a facility
 * using the PostGIS GIST spatial index for the /facility/:id location map.
 */
export async function listNearbyGeocodedPeers(
  db: QueryDbClient,
  excludeFacilityNumber: string,
  lat: number,
  lng: number,
  radiusMiles = 5,
  limit = 12,
): Promise<MapPointRecord[]> {
  const excludeId = normalizeFacilityNumber(excludeFacilityNumber);
  const radiusMeters = Math.min(Math.max(radiusMiles, 0.5), 25) * METERS_PER_MILE;
  const maxRows = Math.min(Math.max(limit, 1), 30);

  const distanceExpr = sql<number>`ST_Distance(${facilities.geom}, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography) / ${METERS_PER_MILE}`;

  const rows = await db
    .select({
      id: facilities.cdssFacilityNumber,
      name: facilities.name,
      lat: facilities.lat,
      lng: facilities.lng,
      capacity: facilities.capacity,
      facilityType: facilities.facilityType,
      licenseStatus: facilities.licenseStatus,
      alw: facilities.acceptsAlwMediCal,
      typeA: sql<number>`(${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA})::int`,
      typeB: sql<number>`(${facilities.inspectTypeB} + ${facilities.otherTypeB} + ${facilities.complaintTypeB})::int`,
      city: facilities.city,
      county: facilities.county,
      address: facilities.address,
      zip: facilities.zip,
      phone: facilities.phone,
      distanceMiles: distanceExpr,
    })
    .from(facilities)
    .where(
      and(
        sql`${facilities.cdssFacilityNumber} <> ${excludeId}`,
        inArray(facilities.licenseStatus, ["Licensed", "Probation"]),
        sql`${facilities.geom} IS NOT NULL`,
        sql`ST_DWithin(${facilities.geom}, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography, ${radiusMeters})`,
      ),
    )
    .orderBy(asc(distanceExpr), asc(facilities.name))
    .limit(maxRows);

  return rows
    .filter((r) => r.lat !== null && r.lng !== null)
    .map((r) => ({
      id: r.id,
      name: r.name,
      lat: Number(Number(r.lat).toFixed(5)),
      lng: Number(Number(r.lng).toFixed(5)),
      capacity: r.capacity,
      facilityType: r.facilityType as FacilityTypeCode,
      licenseStatus: r.licenseStatus as NormalizedLicenseStatus,
      alw: r.alw,
      typeA: Number(r.typeA ?? 0),
      typeB: Number(r.typeB ?? 0),
      city: r.city,
      county: r.county,
      address: r.address,
      zip: r.zip,
      phone: r.phone,
      distanceMiles: r.distanceMiles !== null ? Number(Number(r.distanceMiles).toFixed(2)) : null,
    }));
}
