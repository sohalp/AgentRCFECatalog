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
  countyDemographics,
  facilities,
  facilityChangeEvents,
  facilityClaimRequests,
  healthcareFacilities,
  inspections,
  proAccessRequests,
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
  dementiaOnly?: boolean;
  hospiceOnly?: boolean;
  nonAmbulatoryOnly?: boolean;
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

export interface OperatorSisterFacility {
  cdssFacilityNumber: string;
  name: string;
  city: string | null;
  county: string | null;
  licenseStatus: string;
  capacity: number | null;
  typeACitations: number;
  typeBCitations: number;
}

export interface OperatorPortfolioSummary {
  licensee: string;
  totalFacilities: number;
  licensedFacilities: number;
  probationFacilities: number;
  closedFacilities: number;
  totalLicensedBeds: number;
  totalTypeACitations: number;
  totalTypeBCitations: number;
  sisterFacilities: OperatorSisterFacility[];
}

export interface RepeatCitationSummary {
  baseSection: string;
  authority: "Title 22 CCR" | "CA Health & Safety Code";
  title: string;
  count: number;
  latestPocDate: string | null;
}

export type InspectionFreshnessBand = "recent" | "moderate" | "overdue" | "unrecorded";

export interface ComplianceSignals {
  complaintSubstantiationRatePct: number | null;
  totalAllegations: number;
  substantiatedAllegations: number;
  daysSinceLastVisit: number | null;
  inspectionFreshness: InspectionFreshnessBand;
  administratorChanges12m: number;
}

export interface NearestHospitalRecord {
  oshpdId: string;
  facilityName: string;
  erServiceLevel: string | null;
  hasEmergencyDept: boolean;
  totalBeds: number | null;
  city: string | null;
  county: string | null;
  distanceMiles: number;
}

export interface CountyDemographicsRecord {
  county: string;
  countyFips: string;
  popVintageYear: number;
  incomeVintageYear: number | null;
  totalPopulation: number;
  pop65Plus: number;
  pop75Plus: number;
  pop85Plus: number;
  medianAge: number | null;
  medianHouseholdIncome: number | null;
  bedsPer1kSeniors75Plus: number | null;
  senior75PlusSharePct: number | null;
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
  operatorPortfolio?: OperatorPortfolioSummary | null;
  repeatCitations?: RepeatCitationSummary[];
  complianceSignals?: ComplianceSignals;
  nearestHospitals?: NearestHospitalRecord[];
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
    licensedBeds?: number;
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
  demographics?: CountyDemographicsRecord | null;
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
  totalAllegations: facilities.totalAllegations,
  substantiatedAllegations: facilities.substantiatedAllegations,
  inconclusiveAllegations: facilities.inconclusiveAllegations,
  unsubstantiatedAllegations: facilities.unsubstantiatedAllegations,
  lastVerifiedAt: facilities.lastVerifiedAt,
  dementiaCareCleared: facilities.dementiaCareCleared,
  delayedEgressApproved: facilities.delayedEgressApproved,
  hospiceWaiverApproved: facilities.hospiceWaiverApproved,
  hospiceWaiverCapacity: facilities.hospiceWaiverCapacity,
  nonAmbulatoryCapacity: facilities.nonAmbulatoryCapacity,
  bedriddenCapacity: facilities.bedriddenCapacity,
  cdssClientServedCodes: facilities.cdssClientServedCodes,
  cdssClearanceComments: facilities.cdssClearanceComments,
  districtOfficeName: facilities.districtOfficeName,
  districtOfficePhone: facilities.districtOfficePhone,
  clinicalVerifiedAt: facilities.clinicalVerifiedAt,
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

const IGNORED_LICENSEES = new Set([
  "",
  "NONE",
  "N/A",
  "NA",
  "UNKNOWN",
  "NOT LISTED",
  "UNAVAILABLE",
  "-",
]);

export function computeRepeatCitations(
  rawCitations: ReadonlyArray<{ rawCode: string; baseSection?: string; pocDate: string | null }>,
): RepeatCitationSummary[] {
  const bySection = new Map<string, { count: number; latestPocDate: string | null }>();
  for (const c of rawCitations) {
    const base = (c.baseSection ?? lookupRegulation(c.rawCode).code).trim();
    if (!base) continue;
    const prev = bySection.get(base);
    if (!prev) {
      bySection.set(base, { count: 1, latestPocDate: c.pocDate });
    } else {
      prev.count += 1;
      if (c.pocDate && (!prev.latestPocDate || c.pocDate > prev.latestPocDate)) {
        prev.latestPocDate = c.pocDate;
      }
    }
  }

  const repeats: RepeatCitationSummary[] = [];
  for (const [baseSection, agg] of bySection.entries()) {
    if (agg.count < 2) continue;
    const def = lookupRegulation(baseSection);
    repeats.push({
      baseSection: def.code,
      authority: def.authority,
      title: def.title,
      count: agg.count,
      latestPocDate: agg.latestPocDate,
    });
  }

  return repeats.sort(
    (a, b) => b.count - a.count || a.baseSection.localeCompare(b.baseSection),
  );
}

export function computeComplianceSignals(params: {
  totalAllegations: number;
  substantiatedAllegations: number;
  lastVisitDate: string | null;
  administratorChanges12m: number;
  referenceDate?: Date;
}): ComplianceSignals {
  const totalAllegations = Math.max(0, params.totalAllegations);
  const substantiatedAllegations = Math.max(0, params.substantiatedAllegations);
  const complaintSubstantiationRatePct =
    totalAllegations > 0
      ? Number(((substantiatedAllegations / totalAllegations) * 100).toFixed(1))
      : null;

  let daysSinceLastVisit: number | null = null;
  let inspectionFreshness: InspectionFreshnessBand = "unrecorded";
  if (params.lastVisitDate) {
    const visitMs = Date.parse(`${params.lastVisitDate}T00:00:00Z`);
    if (Number.isFinite(visitMs)) {
      const refMs = (params.referenceDate ?? new Date()).getTime();
      const diffDays = Math.max(0, Math.floor((refMs - visitMs) / 86_400_000));
      daysSinceLastVisit = diffDays;
      if (diffDays <= 365) inspectionFreshness = "recent";
      else if (diffDays <= 730) inspectionFreshness = "moderate";
      else inspectionFreshness = "overdue";
    }
  }

  return {
    complaintSubstantiationRatePct,
    totalAllegations,
    substantiatedAllegations,
    daysSinceLastVisit,
    inspectionFreshness,
    administratorChanges12m: Math.max(0, params.administratorChanges12m),
  };
}

export async function getOperatorPortfolio(
  db: QueryDbClient,
  licensee: string | null,
  currentFacilityNumber: string,
  currentCounty: string | null,
): Promise<OperatorPortfolioSummary | null> {
  const normalized = licensee?.trim().toUpperCase() ?? "";
  if (!normalized || IGNORED_LICENSEES.has(normalized)) {
    return null;
  }

  const peers = await db
    .select({
      cdssFacilityNumber: facilities.cdssFacilityNumber,
      name: facilities.name,
      city: facilities.city,
      county: facilities.county,
      licenseStatus: facilities.licenseStatus,
      capacity: facilities.capacity,
      typeACitations: sql<number>`(${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA})::int`,
      typeBCitations: sql<number>`(${facilities.inspectTypeB} + ${facilities.otherTypeB} + ${facilities.complaintTypeB})::int`,
    })
    .from(facilities)
    .where(
      and(
        sql`${facilities.licensee} IS NOT NULL`,
        sql`TRIM(${facilities.licensee}) <> ''`,
        sql`UPPER(TRIM(${facilities.licensee})) = ${normalized}`,
      ),
    )
    .limit(200);

  if (peers.length <= 1) {
    return null;
  }

  let licensedFacilities = 0;
  let probationFacilities = 0;
  let closedFacilities = 0;
  let totalLicensedBeds = 0;
  let totalTypeACitations = 0;
  let totalTypeBCitations = 0;

  for (const p of peers) {
    if (p.licenseStatus === "Licensed") {
      licensedFacilities += 1;
      if (p.capacity && p.capacity > 0) totalLicensedBeds += p.capacity;
    } else if (p.licenseStatus === "Probation") {
      probationFacilities += 1;
    } else if (p.licenseStatus === "Closed") {
      closedFacilities += 1;
    }
    totalTypeACitations += p.typeACitations;
    totalTypeBCitations += p.typeBCitations;
  }

  const currentCountyUpper = currentCounty?.trim().toUpperCase() ?? null;
  const sisters = peers
    .filter((p) => p.cdssFacilityNumber !== currentFacilityNumber)
    .sort((a, b) => {
      // Prioritize Probation alerts first, then Licensed same-county, then higher Type A, then name
      const aProb = a.licenseStatus === "Probation" ? 1 : 0;
      const bProb = b.licenseStatus === "Probation" ? 1 : 0;
      if (bProb !== aProb) return bProb - aProb;

      const aActive = a.licenseStatus === "Licensed" ? 1 : 0;
      const bActive = b.licenseStatus === "Licensed" ? 1 : 0;
      if (bActive !== aActive) return bActive - aActive;

      const aSameCounty =
        currentCountyUpper && a.county?.trim().toUpperCase() === currentCountyUpper ? 1 : 0;
      const bSameCounty =
        currentCountyUpper && b.county?.trim().toUpperCase() === currentCountyUpper ? 1 : 0;
      if (bSameCounty !== aSameCounty) return bSameCounty - aSameCounty;

      if (b.typeACitations !== a.typeACitations) return b.typeACitations - a.typeACitations;
      return a.name.localeCompare(b.name);
    })
    .slice(0, 5);

  return {
    licensee: licensee!.trim(),
    totalFacilities: peers.length,
    licensedFacilities,
    probationFacilities,
    closedFacilities,
    totalLicensedBeds,
    totalTypeACitations,
    totalTypeBCitations,
    sisterFacilities: sisters,
  };
}

export async function listNearestHospitals(
  db: QueryDbClient,
  lat: number | null,
  lng: number | null,
  limit = 3,
): Promise<NearestHospitalRecord[]> {
  if (lat === null || lng === null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return [];
  }
  const safeLimit = Math.min(Math.max(limit, 1), 10);
  try {
    const pointExpr = sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography`;
    const distanceExpr = sql<number>`ROUND((ST_Distance(${healthcareFacilities.geom}, ${pointExpr}) / ${METERS_PER_MILE})::numeric, 1)::float8`;
    const rows = await db
      .select({
        oshpdId: healthcareFacilities.oshpdId,
        facilityName: healthcareFacilities.facilityName,
        erServiceLevel: healthcareFacilities.erServiceLevel,
        hasEmergencyDept: healthcareFacilities.hasEmergencyDept,
        totalBeds: healthcareFacilities.totalBeds,
        city: healthcareFacilities.city,
        county: healthcareFacilities.county,
        distanceMiles: distanceExpr,
      })
      .from(healthcareFacilities)
      .orderBy(sql`${healthcareFacilities.geom} <-> ${pointExpr}`)
      .limit(safeLimit);

    return rows.map((r) => ({
      oshpdId: r.oshpdId,
      facilityName: r.facilityName,
      erServiceLevel: r.erServiceLevel,
      hasEmergencyDept: r.hasEmergencyDept,
      totalBeds: r.totalBeds,
      city: r.city,
      county: r.county,
      distanceMiles: Number(r.distanceMiles),
    }));
  } catch {
    // Graceful degradation if healthcare_facilities table has not yet been migrated/seeded
    return [];
  }
}

export async function getDetailedFacilityProfile(
  db: QueryDbClient,
  cdssFacilityNumber: string,
): Promise<DetailedFacilityProfile | null> {
  const normalizedId = normalizeFacilityNumber(cdssFacilityNumber);

  // Parallel roundtrip 1: core facility, citations, inspections, complaints, and 12m admin turnover
  const [facilityRows, facilityCitations, recentInspections, allRecentComplaints, adminChangeRows] =
    await Promise.all([
      db
        .select(CANONICAL_FACILITY_COLUMNS)
        .from(facilities)
        .where(eq(facilities.cdssFacilityNumber, normalizedId))
        .limit(1),
      db
        .select({
          rawCode: citations.rawCode,
          baseSection: citations.baseSection,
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
      db
        .select({ cnt: sql<number>`COUNT(*)::int` })
        .from(facilityChangeEvents)
        .where(
          and(
            eq(facilityChangeEvents.cdssFacilityNumber, normalizedId),
            eq(facilityChangeEvents.eventType, "administrator_changed"),
            sql`${facilityChangeEvents.detectedAt} >= NOW() - INTERVAL '365 days'`,
          ),
        ),
    ]);

  const row = facilityRows[0];
  if (!row) return null;

  // Parallel roundtrip 2: indexed operator portfolio rollup + PostGIS KNN nearest hospitals
  const [operatorPortfolio, nearestHospitals] = await Promise.all([
    getOperatorPortfolio(db, row.licensee, normalizedId, row.county),
    listNearestHospitals(db, row.lat, row.lng, 3),
  ]);

  const facility = serializeCanonicalFacility(
    {
      ...row,
      licenseStatus: row.licenseStatus as NormalizedLicenseStatus,
      facilityType: row.facilityType as FacilityTypeCode,
    },
    facilityCitations,
    allRecentComplaints,
  );

  const repeatCitations = computeRepeatCitations(facilityCitations);
  const complianceSignals = computeComplianceSignals({
    totalAllegations: row.totalAllegations,
    substantiatedAllegations: row.substantiatedAllegations,
    lastVisitDate: row.lastVisitDate,
    administratorChanges12m: adminChangeRows[0]?.cnt ?? 0,
  });

  return {
    facility,
    statusWarning: buildStatusWarning(facility.license_status),
    recentInspections,
    recentComplaints: allRecentComplaints.slice(0, 25),
    operatorPortfolio,
    repeatCitations,
    complianceSignals,
    nearestHospitals,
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
  if (filter.dementiaOnly) {
    conditions.push(eq(facilities.dementiaCareCleared, true));
  }
  if (filter.hospiceOnly) {
    conditions.push(eq(facilities.hospiceWaiverApproved, true));
  }
  if (filter.nonAmbulatoryOnly) {
    conditions.push(sql`${facilities.nonAmbulatoryCapacity} > 0`);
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

function buildCountyDemographicsRecord(
  row: typeof countyDemographics.$inferSelect,
  licensedBeds: number,
): CountyDemographicsRecord {
  const bedsPer1kSeniors75Plus =
    row.pop75Plus > 0 ? Number(((licensedBeds / row.pop75Plus) * 1000).toFixed(1)) : null;
  const senior75PlusSharePct =
    row.totalPopulation > 0 ? Number(((row.pop75Plus / row.totalPopulation) * 100).toFixed(1)) : null;
  return {
    county: row.county,
    countyFips: row.countyFips,
    popVintageYear: row.popVintageYear,
    incomeVintageYear: row.incomeVintageYear ?? null,
    totalPopulation: row.totalPopulation,
    pop65Plus: row.pop65Plus,
    pop75Plus: row.pop75Plus,
    pop85Plus: row.pop85Plus,
    medianAge: row.medianAge !== null ? Number(row.medianAge) : null,
    medianHouseholdIncome: row.medianHouseholdIncome ?? null,
    bedsPer1kSeniors75Plus,
    senior75PlusSharePct,
  };
}

async function fetchAllCountyDemographicsSafe(
  db: QueryDbClient,
): Promise<Array<typeof countyDemographics.$inferSelect>> {
  try {
    return await db.select().from(countyDemographics);
  } catch {
    return [];
  }
}

export async function getCountyCatalogSummary(
  db: QueryDbClient,
  county?: string,
): Promise<CountyCatalogSummary> {
  const normCounty = normalizeCounty(county);
  const whereClause = normCounty ? eq(facilities.county, normCounty) : undefined;

  const [[totalsRow], [lastSync], demoRows] = await Promise.all([
    db
      .select({
        totalFacilities: sql<number>`COUNT(*)::int`,
        licensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')::int`,
        licensedBeds: sql<number>`COALESCE(SUM(${facilities.capacity}) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.capacity} > 0), 0)::int`,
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
    fetchAllCountyDemographicsSafe(db),
  ]);

  const licensedBeds = totalsRow?.licensedBeds ?? 0;
  let demographics: CountyDemographicsRecord | null = null;
  if (demoRows.length > 0) {
    if (normCounty) {
      const match = demoRows.find((d) => d.county === normCounty);
      if (match) {
        demographics = buildCountyDemographicsRecord(match, licensedBeds);
      }
    } else {
      let totalPopulation = 0;
      let pop65Plus = 0;
      let pop75Plus = 0;
      let pop85Plus = 0;
      let weightedIncomeSum = 0;
      let weightedIncomePop = 0;
      let popVintageYear = 0;
      let incomeVintageYear: number | null = null;
      for (const d of demoRows) {
        totalPopulation += d.totalPopulation;
        pop65Plus += d.pop65Plus;
        pop75Plus += d.pop75Plus;
        pop85Plus += d.pop85Plus;
        if (d.popVintageYear > popVintageYear) popVintageYear = d.popVintageYear;
        if (d.incomeVintageYear && (!incomeVintageYear || d.incomeVintageYear > incomeVintageYear)) {
          incomeVintageYear = d.incomeVintageYear;
        }
        if (d.medianHouseholdIncome && d.medianHouseholdIncome > 0) {
          weightedIncomeSum += d.medianHouseholdIncome * d.totalPopulation;
          weightedIncomePop += d.totalPopulation;
        }
      }
      if (totalPopulation > 0) {
        demographics = {
          county: "CALIFORNIA",
          countyFips: "06000",
          popVintageYear,
          incomeVintageYear,
          totalPopulation,
          pop65Plus,
          pop75Plus,
          pop85Plus,
          medianAge: null,
          medianHouseholdIncome:
            weightedIncomePop > 0 ? Math.round(weightedIncomeSum / weightedIncomePop) : null,
          bedsPer1kSeniors75Plus:
            pop75Plus > 0 ? Number(((licensedBeds / pop75Plus) * 1000).toFixed(1)) : null,
          senior75PlusSharePct: Number(((pop75Plus / totalPopulation) * 100).toFixed(1)),
        };
      }
    }
  }

  return {
    scopeCounty: normCounty,
    totals: totalsRow ?? {
      totalFacilities: 0,
      licensed: 0,
      licensedBeds: 0,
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
    demographics,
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
  demographics?: CountyDemographicsRecord | null;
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
    pop75Plus?: number | null;
    bedsPer1kSeniors75Plus?: number | null;
    demographicsPopVintageYear?: number | null;
    demographicsIncomeVintageYear?: number | null;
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
  const [[facAgg], countyRows, topCitationRows, [citationTotalRow], [lastSync], demoRows] =
    await Promise.all([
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
    fetchAllCountyDemographicsSafe(db),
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

  const demoByCounty = new Map(demoRows.map((d) => [d.county, d]));
  const seenCounties = new Set<string>();

  const counties: CountyInsightRow[] = countyRows.map((r) => {
    seenCounties.add(r.county);
    const d = demoByCounty.get(r.county);
    return {
      county: r.county,
      slug: r.county.toLowerCase().replace(/\s+/g, "-"),
      total: r.total,
      licensed: r.licensed,
      licensedBeds: r.licensedBeds,
      alwLicensed: r.alwLicensed,
      zeroTypeALicensed: r.zeroTypeALicensed,
      smallBoardAndCareLicensed: r.smallBoardAndCareLicensed,
      demographics: d ? buildCountyDemographicsRecord(d, r.licensedBeds) : null,
    };
  });

  // Include California counties with 0 CDSS RCFE records so all 58 counties carry Census senior-demand context
  for (const d of demoRows) {
    if (seenCounties.has(d.county)) continue;
    counties.push({
      county: d.county,
      slug: d.county.toLowerCase().replace(/\s+/g, "-"),
      total: 0,
      licensed: 0,
      licensedBeds: 0,
      alwLicensed: 0,
      zeroTypeALicensed: 0,
      smallBoardAndCareLicensed: 0,
      demographics: buildCountyDemographicsRecord(d, 0),
    });
  }

  const statewidePop75Plus =
    demoRows.length > 0 ? demoRows.reduce((acc, d) => acc + d.pop75Plus, 0) : null;
  const statewideBedsPer1kSeniors75Plus =
    statewidePop75Plus && statewidePop75Plus > 0
      ? Number(((licensedBeds / statewidePop75Plus) * 1000).toFixed(1))
      : null;
  const demographicsPopVintageYear =
    demoRows.length > 0 ? Math.max(...demoRows.map((d) => d.popVintageYear)) : null;
  const demographicsIncomeVintageYear =
    demoRows.some((d) => d.incomeVintageYear !== null)
      ? Math.max(...demoRows.map((d) => d.incomeVintageYear ?? 0))
      : null;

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
      pop75Plus: statewidePop75Plus,
      bedsPer1kSeniors75Plus: statewideBedsPer1kSeniors75Plus,
      demographicsPopVintageYear,
      demographicsIncomeVintageYear,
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

export interface DataSourceFeedStatus {
  jobType:
    | "cdss_csv"
    | "cdss_clinical"
    | "dhcs_alw"
    | "hcai_hospitals"
    | "census_demographics"
    | "geocode_census";
  agency: string;
  datasetName: string;
  officialPortalUrl: string;
  cadence: string;
  scopeNote: string;
  lastSucceededAt: string | null;
  sourceFilename: string | null;
  sourceSha256: string | null;
  recordsRead: number | null;
}

export interface DataSourcesLedger {
  generatedAt: string;
  coverage: {
    totalFacilities: number;
    licensedFacilities: number;
    clinicalVerifiedFacilities: number;
    alwLicensedFacilities: number;
    geocodedFacilities: number;
    acuteHospitals: number;
    countiesDemographics: number;
  };
  feeds: DataSourceFeedStatus[];
}

const OFFICIAL_FEED_DEFINITIONS: ReadonlyArray<{
  jobType: DataSourceFeedStatus["jobType"];
  agency: string;
  datasetName: string;
  officialPortalUrl: string;
  cadence: string;
  scopeNote: string;
}> = [
  {
    jobType: "cdss_csv",
    agency: "California Department of Social Services (CDSS CCLD)",
    datasetName: "RCFE Facility Roster, Licensing Status, Visits, Citations & Complaints CSV",
    officialPortalUrl: "https://www.ccld.dss.ca.gov/carefacilitysearch/",
    cadence: "Daily automated sync (GitHub Actions)",
    scopeNote:
      "Authoritative source for 9-digit CDSS Facility Numbers, active/pending/probation/closed statuses, bed capacity, licensee/administrator names, visit dates, Type A & Type B citation counts, Title 22 statute codes, and complaint outcomes.",
  },
  {
    jobType: "cdss_clinical",
    agency: "California Department of Social Services (CDSS CCLD)",
    datasetName: "FacilityDetail Transparency API (Clinical Clearances, Waivers & District Offices)",
    officialPortalUrl: "https://www.ccld.dss.ca.gov/carefacilitysearch/",
    cadence: "Same-day on license/visit changes + 150-home daily rolling sweep",
    scopeNote:
      "Deterministically parsed official Client Served codes (e.g., 983 - RCFE / DEMENTIA), verbatim licensing clearance notes (Delayed Egress, Hospice Waiver capacity, Non-Ambulatory and Bedridden bed limits), and CDSS District Office contact details.",
  },
  {
    jobType: "dhcs_alw",
    agency: "California Department of Health Care Services (DHCS)",
    datasetName: "Medi-Cal Assisted Living Waiver (ALW) Participating Facilities GIS Roster",
    officialPortalUrl: "https://www.dhcs.ca.gov/services/ltc/Pages/AssistedLivingWaiver.aspx",
    cadence: "Daily automated sync",
    scopeNote:
      "Official roster of RCFEs participating in California's Medi-Cal Assisted Living Waiver across participating counties. Matched deterministically by CDSS license number, normalized address+ZIP, or phone+ZIP.",
  },
  {
    jobType: "hcai_hospitals",
    agency: "California Dept. of Health Care Access & Information (HCAI / CHHS Open Data)",
    datasetName: "Licensed Healthcare Facility Listing — General Acute Care Hospitals & Emergency Departments",
    officialPortalUrl: "https://data.chhs.ca.gov/dataset/licensed-healthcare-facility-listing",
    cadence: "Monthly automated refresh",
    scopeNote:
      "Active California General Acute Care Hospitals, ER service levels, and hospital bed counts used to compute PostGIS straight-line distances on facility dossiers.",
  },
  {
    jobType: "census_demographics",
    agency: "U.S. Census Bureau",
    datasetName: "County Population Estimates by Age (Vintage 2025 PopEst) & Median Household Income (2024 SAIPE)",
    officialPortalUrl: "https://www.census.gov/programs-surveys/popest.html",
    cadence: "Quarterly automated refresh",
    scopeNote:
      "Official California 58-county population aged 65+, 75+, and 85+ plus median household income used to compute Licensed Beds per 1,000 Seniors (75+) in the Data Atlas and County pages.",
  },
  {
    jobType: "geocode_census",
    agency: "U.S. Census Bureau",
    datasetName: "TIGER/Line Address Batch Geocoder",
    officialPortalUrl: "https://geocoding.geo.census.gov/geocoder/",
    cadence: "Daily on newly added or updated facility addresses",
    scopeNote:
      "Converts official CDSS street addresses into WGS84 coordinates (PostGIS geography points) for radius search, neighborhood maps, and hospital proximity calculations.",
  },
];

export async function getDataSourcesLedger(db: QueryDbClient): Promise<DataSourcesLedger> {
  const [facilityCountsRows, hospitalCountRows, demoCountRows, latestSyncRows] = await Promise.all([
    db
      .select({
        totalFacilities: sql<number>`COUNT(*)::int`,
        licensedFacilities: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')::int`,
        clinicalVerifiedFacilities: sql<number>`COUNT(*) FILTER (WHERE ${facilities.clinicalVerifiedAt} IS NOT NULL)::int`,
        alwLicensedFacilities: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.acceptsAlwMediCal} = true)::int`,
        geocodedFacilities: sql<number>`COUNT(*) FILTER (WHERE ${facilities.geom} IS NOT NULL)::int`,
      })
      .from(facilities),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(healthcareFacilities)
      .catch(() => [{ total: 0 }]),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(countyDemographics)
      .catch(() => [{ total: 0 }]),
    db
      .select({
        jobType: syncRuns.jobType,
        sourceFilename: syncRuns.sourceFilename,
        sourceSha256: syncRuns.sourceSha256,
        recordsRead: syncRuns.recordsRead,
        finishedAt: syncRuns.finishedAt,
      })
      .from(syncRuns)
      .where(
        and(
          eq(syncRuns.status, "succeeded"),
          inArray(syncRuns.jobType, [
            "cdss_csv",
            "cdss_clinical",
            "dhcs_alw",
            "hcai_hospitals",
            "census_demographics",
            "geocode_census",
          ]),
        ),
      )
      .orderBy(desc(syncRuns.finishedAt))
      .limit(40),
  ]);

  const latestByJob = new Map<
    string,
    {
      sourceFilename: string | null;
      sourceSha256: string | null;
      recordsRead: number | null;
      finishedAt: Date | null;
    }
  >();
  for (const row of latestSyncRows) {
    if (!latestByJob.has(row.jobType)) {
      latestByJob.set(row.jobType, {
        sourceFilename: row.sourceFilename ?? null,
        sourceSha256: row.sourceSha256 ?? null,
        recordsRead: row.recordsRead ?? null,
        finishedAt: row.finishedAt ?? null,
      });
    }
  }

  const fc = facilityCountsRows[0];
  return {
    generatedAt: new Date().toISOString(),
    coverage: {
      totalFacilities: fc?.totalFacilities ?? 0,
      licensedFacilities: fc?.licensedFacilities ?? 0,
      clinicalVerifiedFacilities: fc?.clinicalVerifiedFacilities ?? 0,
      alwLicensedFacilities: fc?.alwLicensedFacilities ?? 0,
      geocodedFacilities: fc?.geocodedFacilities ?? 0,
      acuteHospitals: hospitalCountRows[0]?.total ?? 0,
      countiesDemographics: demoCountRows[0]?.total ?? 0,
    },
    feeds: OFFICIAL_FEED_DEFINITIONS.map((def) => {
      const run = latestByJob.get(def.jobType);
      return {
        ...def,
        lastSucceededAt: run?.finishedAt ? run.finishedAt.toISOString() : null,
        sourceFilename: run?.sourceFilename ?? null,
        sourceSha256: run?.sourceSha256 ?? null,
        recordsRead: run?.recordsRead ?? null,
      };
    }),
  };
}

export type ChangeFeedEventFilter =
  | "all"
  | "type_a_increase"
  | "status_changed"
  | "citations_changed"
  | "administrator_changed"
  | "capacity_changed"
  | "alw_changed"
  | "facility_added"
  | "clinical_clearance_changed";

export type ChangeTransitionFocus =
  | "any"
  | "newly_licensed"
  | "entered_probation"
  | "closed";

export interface FacilityChangeFeedItem {
  id: number;
  cdssFacilityNumber: string;
  facilityName: string;
  city: string | null;
  county: string | null;
  licenseStatus: string;
  capacity: number | null;
  licensee?: string | null;
  administrator?: string | null;
  phone?: string | null;
  sourceUrl?: string;
  eventType: string;
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
  typeADelta: number | null;
  typeBDelta: number | null;
  detectedAt: string;
}

export interface FacilityChangeFeedResult {
  days: number;
  county: string | null;
  eventFilter: ChangeFeedEventFilter;
  transitionFocus?: ChangeTransitionFocus;
  totalMatchingFiltered?: number;
  totals: {
    totalEvents: number;
    statusChanged: number;
    citationsChanged: number;
    typeAIncreases: number;
    administratorChanged: number;
    capacityChanged: number;
    alwChanged: number;
    facilityAdded: number;
    clinicalClearanceChanged: number;
  };
  events: FacilityChangeFeedItem[];
}

function parseCitationCounterPair(val: string | null): { typeA: number; typeB: number } | null {
  if (!val) return null;
  const m = /^A:(\d+),B:(\d+)$/.exec(val.trim());
  if (!m) return null;
  return { typeA: Number(m[1]), typeB: Number(m[2]) };
}

function matchesTransitionFocus(
  eventType: string,
  newValue: string | null,
  focus: ChangeTransitionFocus,
): boolean {
  if (focus === "any") return true;
  if (focus === "newly_licensed") {
    return (eventType === "status_changed" || eventType === "facility_added") && newValue === "Licensed";
  }
  if (focus === "entered_probation") {
    return eventType === "status_changed" && newValue === "Probation";
  }
  if (focus === "closed") {
    return eventType === "status_changed" && newValue === "Closed";
  }
  return true;
}

const FEED_EVENT_TYPES = [
  "status_changed",
  "citations_changed",
  "administrator_changed",
  "capacity_changed",
  "alw_changed",
  "facility_added",
  "clinical_clearance_changed",
] as const;

export async function getRecentFacilityChanges(
  db: QueryDbClient,
  options: {
    county?: string;
    eventFilter?: ChangeFeedEventFilter;
    transitionFocus?: ChangeTransitionFocus;
    days?: number;
    limit?: number;
  } = {},
): Promise<FacilityChangeFeedResult> {
  const days = Math.min(Math.max(Math.trunc(options.days ?? 30), 1), 90);
  const limit = Math.min(Math.max(Math.trunc(options.limit ?? 60), 1), 200);
  const normCounty = normalizeCounty(options.county) ?? null;
  const eventFilter: ChangeFeedEventFilter = options.eventFilter ?? "all";
  const transitionFocus: ChangeTransitionFocus = options.transitionFocus ?? "any";

  // Ignore the initial Dec 9 ALW bulk-seed noise when querying general feed by looking at rolling days window
  const cutoffDate = new Date(Date.now() - days * 86_400_000);
  const baseConds: SQL[] = [
    gte(facilityChangeEvents.detectedAt, cutoffDate),
    inArray(facilityChangeEvents.eventType, [...FEED_EVENT_TYPES]),
  ];
  if (normCounty) {
    baseConds.push(sql`UPPER(TRIM(${facilities.county})) = ${normCounty}`);
  }

  const listConds: SQL[] = [...baseConds];
  if (eventFilter === "type_a_increase") {
    listConds.push(eq(facilityChangeEvents.eventType, "citations_changed"));
  } else if (eventFilter !== "all") {
    listConds.push(eq(facilityChangeEvents.eventType, eventFilter));
  }

  if (transitionFocus === "newly_licensed") {
    listConds.push(
      and(
        inArray(facilityChangeEvents.eventType, ["status_changed", "facility_added"]),
        eq(facilityChangeEvents.newValue, "Licensed"),
      )!,
    );
  } else if (transitionFocus === "entered_probation") {
    listConds.push(
      and(
        eq(facilityChangeEvents.eventType, "status_changed"),
        eq(facilityChangeEvents.newValue, "Probation"),
      )!,
    );
  } else if (transitionFocus === "closed") {
    listConds.push(
      and(
        eq(facilityChangeEvents.eventType, "status_changed"),
        eq(facilityChangeEvents.newValue, "Closed"),
      )!,
    );
  }

  // Fetch both summary rows (capped at last 2,500 events in window for fast aggregation) and filtered page
  const [summaryRows, rawRows] = await Promise.all([
    db
      .select({
        eventType: facilityChangeEvents.eventType,
        oldValue: facilityChangeEvents.oldValue,
        newValue: facilityChangeEvents.newValue,
      })
      .from(facilityChangeEvents)
      .innerJoin(facilities, eq(facilityChangeEvents.cdssFacilityNumber, facilities.cdssFacilityNumber))
      .where(and(...baseConds))
      .orderBy(desc(facilityChangeEvents.detectedAt))
      .limit(2500),
    db
      .select({
        id: facilityChangeEvents.id,
        cdssFacilityNumber: facilityChangeEvents.cdssFacilityNumber,
        facilityName: facilities.name,
        city: facilities.city,
        county: facilities.county,
        licenseStatus: facilities.licenseStatus,
        capacity: facilities.capacity,
        licensee: facilities.licensee,
        administrator: facilities.administrator,
        phone: facilities.phone,
        sourceUrl: facilities.sourceUrl,
        eventType: facilityChangeEvents.eventType,
        fieldName: facilityChangeEvents.fieldName,
        oldValue: facilityChangeEvents.oldValue,
        newValue: facilityChangeEvents.newValue,
        detectedAt: facilityChangeEvents.detectedAt,
      })
      .from(facilityChangeEvents)
      .innerJoin(facilities, eq(facilityChangeEvents.cdssFacilityNumber, facilities.cdssFacilityNumber))
      .where(and(...listConds))
      .orderBy(desc(facilityChangeEvents.detectedAt), desc(facilityChangeEvents.id))
      .limit(eventFilter === "type_a_increase" ? Math.min(limit * 5, 600) : limit),
  ]);

  const totals = {
    totalEvents: summaryRows.length,
    statusChanged: 0,
    citationsChanged: 0,
    typeAIncreases: 0,
    administratorChanged: 0,
    capacityChanged: 0,
    alwChanged: 0,
    facilityAdded: 0,
    clinicalClearanceChanged: 0,
  };

  let totalMatchingFiltered = 0;

  for (const r of summaryRows) {
    let isTypeAIncrease = false;
    if (r.eventType === "status_changed") totals.statusChanged++;
    else if (r.eventType === "citations_changed") {
      totals.citationsChanged++;
      const prev = parseCitationCounterPair(r.oldValue);
      const next = parseCitationCounterPair(r.newValue);
      if (prev && next && next.typeA > prev.typeA) {
        totals.typeAIncreases++;
        isTypeAIncrease = true;
      }
    } else if (r.eventType === "administrator_changed") totals.administratorChanged++;
    else if (r.eventType === "capacity_changed") totals.capacityChanged++;
    else if (r.eventType === "alw_changed") totals.alwChanged++;
    else if (r.eventType === "facility_added") totals.facilityAdded++;
    else if (r.eventType === "clinical_clearance_changed") totals.clinicalClearanceChanged++;

    const matchesEventFilter =
      eventFilter === "all" ||
      (eventFilter === "type_a_increase" ? isTypeAIncrease : r.eventType === eventFilter);
    if (matchesEventFilter && matchesTransitionFocus(r.eventType, r.newValue, transitionFocus)) {
      totalMatchingFiltered++;
    }
  }

  let events: FacilityChangeFeedItem[] = rawRows.map((r) => {
    let typeADelta: number | null = null;
    let typeBDelta: number | null = null;
    if (r.eventType === "citations_changed") {
      const prev = parseCitationCounterPair(r.oldValue);
      const next = parseCitationCounterPair(r.newValue);
      if (prev && next) {
        typeADelta = next.typeA - prev.typeA;
        typeBDelta = next.typeB - prev.typeB;
      }
    }
    return {
      id: r.id,
      cdssFacilityNumber: r.cdssFacilityNumber,
      facilityName: r.facilityName,
      city: r.city,
      county: r.county,
      licenseStatus: r.licenseStatus,
      capacity: r.capacity,
      licensee: r.licensee,
      administrator: r.administrator,
      phone: r.phone,
      sourceUrl: r.sourceUrl,
      eventType: r.eventType,
      fieldName: r.fieldName,
      oldValue: r.oldValue,
      newValue: r.newValue,
      typeADelta,
      typeBDelta,
      detectedAt: r.detectedAt.toISOString(),
    };
  });

  if (eventFilter === "type_a_increase") {
    events = events.filter((e) => e.typeADelta !== null && e.typeADelta > 0).slice(0, limit);
  }

  return {
    days,
    county: normCounty,
    eventFilter,
    transitionFocus,
    totalMatchingFiltered,
    totals,
    events,
  };
}

export interface OperatorPortfolioFacilityItem {
  cdssFacilityNumber: string;
  name: string;
  licensee: string | null;
  city: string | null;
  county: string | null;
  licenseStatus: string;
  capacity: number | null;
  acceptsAlwMediCal: boolean;
  typeACitations: number;
  typeBCitations: number;
  substantiatedComplaints: number;
  lastVisitDate: string | null;
  sourceUrl: string;
}

export interface OperatorPortfolioSearchResult {
  queryLabel: string;
  resolvedFromFacilityNumber: string | null;
  matchedLicensees: string[];
  totalMatching: number;
  summary: {
    totalFacilities: number;
    licensedFacilities: number;
    pendingFacilities: number;
    probationFacilities: number;
    closedFacilities: number;
    totalLicensedBeds: number;
    totalTypeACitations: number;
    totalTypeBCitations: number;
    alwFacilities: number;
    countiesCovered: string[];
  };
  facilities: OperatorPortfolioFacilityItem[];
}

export async function searchOperatorPortfolio(
  db: QueryDbClient,
  options: {
    licenseeQuery?: string;
    cdssFacilityNumber?: string;
    includeClosed?: boolean;
    limit?: number;
  },
): Promise<OperatorPortfolioSearchResult | null> {
  const includeClosed = options.includeClosed ?? true;
  const limit = Math.min(Math.max(Math.trunc(options.limit ?? 20), 1), 100);

  let exactLicensee: string | null = null;
  let resolvedFromFacilityNumber: string | null = null;
  let queryLabel = options.licenseeQuery?.trim() ?? "";

  if (options.cdssFacilityNumber) {
    const normalizedId = normalizeFacilityNumber(options.cdssFacilityNumber);
    const [fac] = await db
      .select({
        cdssFacilityNumber: facilities.cdssFacilityNumber,
        licensee: facilities.licensee,
      })
      .from(facilities)
      .where(eq(facilities.cdssFacilityNumber, normalizedId))
      .limit(1);

    if (!fac) {
      return null;
    }
    resolvedFromFacilityNumber = fac.cdssFacilityNumber;
    const trimmed = fac.licensee?.trim() ?? "";
    if (!trimmed || IGNORED_LICENSEES.has(trimmed.toUpperCase())) {
      return null;
    }
    exactLicensee = trimmed.toUpperCase();
    queryLabel = trimmed;
  }

  if (!exactLicensee && !queryLabel) {
    return null;
  }

  const conds: SQL[] = [
    sql`${facilities.licensee} IS NOT NULL`,
    sql`TRIM(${facilities.licensee}) <> ''`,
  ];

  if (exactLicensee) {
    conds.push(sql`UPPER(TRIM(${facilities.licensee})) = ${exactLicensee}`);
  } else {
    const escaped = queryLabel.slice(0, 120).replace(/[\\%_]/g, "\\$&");
    const pattern = `%${escaped}%`;
    conds.push(sql`${facilities.licensee} ILIKE ${pattern} ESCAPE '\\'`);
  }

  if (!includeClosed) {
    conds.push(sql`${facilities.licenseStatus} <> 'Closed'`);
  }

  const rows = await db
    .select({
      cdssFacilityNumber: facilities.cdssFacilityNumber,
      name: facilities.name,
      licensee: facilities.licensee,
      city: facilities.city,
      county: facilities.county,
      licenseStatus: facilities.licenseStatus,
      capacity: facilities.capacity,
      acceptsAlwMediCal: facilities.acceptsAlwMediCal,
      typeACitations: sql<number>`(${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA})::int`,
      typeBCitations: sql<number>`(${facilities.inspectTypeB} + ${facilities.otherTypeB} + ${facilities.complaintTypeB})::int`,
      substantiatedComplaints: facilities.substantiatedAllegations,
      lastVisitDate: facilities.lastVisitDate,
      sourceUrl: facilities.sourceUrl,
    })
    .from(facilities)
    .where(and(...conds))
    .limit(500);

  if (rows.length === 0) {
    return {
      queryLabel,
      resolvedFromFacilityNumber,
      matchedLicensees: [],
      totalMatching: 0,
      summary: {
        totalFacilities: 0,
        licensedFacilities: 0,
        pendingFacilities: 0,
        probationFacilities: 0,
        closedFacilities: 0,
        totalLicensedBeds: 0,
        totalTypeACitations: 0,
        totalTypeBCitations: 0,
        alwFacilities: 0,
        countiesCovered: [],
      },
      facilities: [],
    };
  }

  const licenseeSet = new Set<string>();
  const countySet = new Set<string>();
  let licensedFacilities = 0;
  let pendingFacilities = 0;
  let probationFacilities = 0;
  let closedFacilities = 0;
  let totalLicensedBeds = 0;
  let totalTypeACitations = 0;
  let totalTypeBCitations = 0;
  let alwFacilities = 0;

  for (const r of rows) {
    if (r.licensee?.trim()) licenseeSet.add(r.licensee.trim());
    if (r.county?.trim() && r.county.trim().toUpperCase() !== "OUT-OF-STATE") {
      countySet.add(r.county.trim().toUpperCase());
    }
    if (r.licenseStatus === "Licensed") {
      licensedFacilities++;
      if (r.capacity && r.capacity > 0) totalLicensedBeds += r.capacity;
    } else if (r.licenseStatus === "Pending") {
      pendingFacilities++;
    } else if (r.licenseStatus === "Probation") {
      probationFacilities++;
    } else if (r.licenseStatus === "Closed") {
      closedFacilities++;
    }
    if (r.acceptsAlwMediCal) alwFacilities++;
    totalTypeACitations += r.typeACitations;
    totalTypeBCitations += r.typeBCitations;
  }

  // Prioritize Probation first, then highest Type A citations, then Licensed, then name
  const sorted = [...rows].sort((a, b) => {
    const aProb = a.licenseStatus === "Probation" ? 1 : 0;
    const bProb = b.licenseStatus === "Probation" ? 1 : 0;
    if (bProb !== aProb) return bProb - aProb;

    if (b.typeACitations !== a.typeACitations) return b.typeACitations - a.typeACitations;

    const aActive = a.licenseStatus === "Licensed" ? 1 : 0;
    const bActive = b.licenseStatus === "Licensed" ? 1 : 0;
    if (bActive !== aActive) return bActive - aActive;

    return a.name.localeCompare(b.name);
  });

  return {
    queryLabel,
    resolvedFromFacilityNumber,
    matchedLicensees: [...licenseeSet].sort().slice(0, 10),
    totalMatching: rows.length,
    summary: {
      totalFacilities: rows.length,
      licensedFacilities,
      pendingFacilities,
      probationFacilities,
      closedFacilities,
      totalLicensedBeds,
      totalTypeACitations,
      totalTypeBCitations,
      alwFacilities,
      countiesCovered: [...countySet].sort(),
    },
    facilities: sorted.slice(0, limit),
  };
}

export type CountyMarketRankBy =
  | "underserved_beds_per_1k_75_plus"
  | "highest_senior_75_plus_pop"
  | "highest_median_income"
  | "most_pending_openings"
  | "highest_alw_coverage"
  | "highest_zero_type_a_rate";

export interface CountyMarketRow {
  rank: number;
  county: string;
  slug: string;
  licensedHomes: number;
  licensedBeds: number;
  pendingHomes: number;
  probationHomes: number;
  alwLicensedHomes: number;
  zeroTypeARatePct: number;
  pop75Plus: number | null;
  pop85Plus: number | null;
  medianHouseholdIncome: number | null;
  bedsPer1kSeniors75Plus: number | null;
}

export interface CountyMarketAnalysisResult {
  rankBy: CountyMarketRankBy;
  minSenior75PlusPop: number;
  statewideBenchmarks: {
    licensedHomes: number;
    licensedBeds: number;
    pendingHomes: number;
    alwLicensedHomes: number;
    zeroTypeARatePct: number;
    pop75Plus: number | null;
    bedsPer1kSeniors75Plus: number | null;
  };
  totalMatching: number;
  counties: CountyMarketRow[];
}

export async function rankCountyMarkets(
  db: QueryDbClient,
  options: {
    counties?: string[];
    rankBy?: CountyMarketRankBy;
    minSenior75PlusPop?: number;
    limit?: number;
  } = {},
): Promise<CountyMarketAnalysisResult> {
  const rankBy: CountyMarketRankBy = options.rankBy ?? "underserved_beds_per_1k_75_plus";
  const minSenior75PlusPop = Math.max(Math.trunc(options.minSenior75PlusPop ?? 5000), 0);
  const limit = Math.min(Math.max(Math.trunc(options.limit ?? 10), 1), 58);

  const [countyAggRows, demoRows] = await Promise.all([
    db
      .select({
        county: sql<string>`UPPER(TRIM(${facilities.county}))`,
        licensedHomes: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')::int`,
        licensedBeds: sql<number>`COALESCE(SUM(${facilities.capacity}) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.capacity} > 0), 0)::int`,
        pendingHomes: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Pending')::int`,
        probationHomes: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Probation')::int`,
        alwLicensedHomes: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.acceptsAlwMediCal} = true)::int`,
        zeroTypeALicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND (${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA}) = 0)::int`,
      })
      .from(facilities)
      .where(sql`${facilities.county} IS NOT NULL AND UPPER(TRIM(${facilities.county})) <> 'OUT-OF-STATE'`)
      .groupBy(sql`UPPER(TRIM(${facilities.county}))`),
    db.select().from(countyDemographics),
  ]);

  const demoByCounty = new Map(demoRows.map((d) => [d.county.trim().toUpperCase(), d]));

  let stateLicensedHomes = 0;
  let stateLicensedBeds = 0;
  let statePendingHomes = 0;
  let stateAlwLicensed = 0;
  let stateZeroTypeA = 0;
  let statePop75Plus = 0;

  const allCounties: Omit<CountyMarketRow, "rank">[] = countyAggRows.map((row) => {
    const key = row.county.trim().toUpperCase();
    const demo = demoByCounty.get(key);
    const pop75Plus = demo?.pop75Plus ?? null;
    const bedsPer1k =
      pop75Plus && pop75Plus > 0
        ? Number(((row.licensedBeds / pop75Plus) * 1000).toFixed(1))
        : null;

    stateLicensedHomes += row.licensedHomes;
    stateLicensedBeds += row.licensedBeds;
    statePendingHomes += row.pendingHomes;
    stateAlwLicensed += row.alwLicensedHomes;
    stateZeroTypeA += row.zeroTypeALicensed;
    if (pop75Plus && pop75Plus > 0) statePop75Plus += pop75Plus;

    return {
      county: key,
      slug: key.toLowerCase().replace(/\s+/g, "-"),
      licensedHomes: row.licensedHomes,
      licensedBeds: row.licensedBeds,
      pendingHomes: row.pendingHomes,
      probationHomes: row.probationHomes,
      alwLicensedHomes: row.alwLicensedHomes,
      zeroTypeARatePct: roundPct(row.zeroTypeALicensed, row.licensedHomes),
      pop75Plus,
      pop85Plus: demo?.pop85Plus ?? null,
      medianHouseholdIncome: demo?.medianHouseholdIncome ?? null,
      bedsPer1kSeniors75Plus: bedsPer1k,
    };
  });

  const requestedCounties =
    options.counties && options.counties.length > 0
      ? new Set(
          options.counties
            .map((c) => normalizeCounty(c))
            .filter((c): c is string => Boolean(c)),
        )
      : null;

  const filtered = allCounties.filter((c) => {
    if (requestedCounties && !requestedCounties.has(c.county)) {
      return false;
    }
    if (!requestedCounties && minSenior75PlusPop > 0) {
      if (c.pop75Plus === null || c.pop75Plus < minSenior75PlusPop) {
        return false;
      }
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (rankBy === "underserved_beds_per_1k_75_plus") {
      const av = a.bedsPer1kSeniors75Plus ?? Number.POSITIVE_INFINITY;
      const bv = b.bedsPer1kSeniors75Plus ?? Number.POSITIVE_INFINITY;
      if (av !== bv) return av - bv;
      return (b.pop75Plus ?? 0) - (a.pop75Plus ?? 0);
    }
    if (rankBy === "highest_senior_75_plus_pop") {
      return (b.pop75Plus ?? -1) - (a.pop75Plus ?? -1);
    }
    if (rankBy === "highest_median_income") {
      return (b.medianHouseholdIncome ?? -1) - (a.medianHouseholdIncome ?? -1);
    }
    if (rankBy === "most_pending_openings") {
      if (b.pendingHomes !== a.pendingHomes) return b.pendingHomes - a.pendingHomes;
      return b.licensedHomes - a.licensedHomes;
    }
    if (rankBy === "highest_alw_coverage") {
      if (b.alwLicensedHomes !== a.alwLicensedHomes) return b.alwLicensedHomes - a.alwLicensedHomes;
      return b.licensedHomes - a.licensedHomes;
    }
    // highest_zero_type_a_rate
    if (b.zeroTypeARatePct !== a.zeroTypeARatePct) return b.zeroTypeARatePct - a.zeroTypeARatePct;
    return b.licensedHomes - a.licensedHomes;
  });

  const ranked: CountyMarketRow[] = filtered.slice(0, limit).map((row, idx) => ({
    rank: idx + 1,
    ...row,
  }));

  return {
    rankBy,
    minSenior75PlusPop: requestedCounties ? 0 : minSenior75PlusPop,
    statewideBenchmarks: {
      licensedHomes: stateLicensedHomes,
      licensedBeds: stateLicensedBeds,
      pendingHomes: statePendingHomes,
      alwLicensedHomes: stateAlwLicensed,
      zeroTypeARatePct: roundPct(stateZeroTypeA, stateLicensedHomes),
      pop75Plus: statePop75Plus > 0 ? statePop75Plus : null,
      bedsPer1kSeniors75Plus:
        statePop75Plus > 0
          ? Number(((stateLicensedBeds / statePop75Plus) * 1000).toFixed(1))
          : null,
    },
    totalMatching: filtered.length,
    counties: ranked,
  };
}

export type ProAccessRole =
  | "vendor"
  | "elder_law"
  | "investor"
  | "discharge_planner"
  | "placement_agency"
  | "operator"
  | "other";

export type ProAccessChannel = "mcp" | "rest_api" | "csv_email_digest";

export type ProAccessWtpBand = "under_49" | "49_149" | "150_plus" | "pay_per_export";

export interface CreateProAccessRequestInput {
  contactName: string;
  email: string;
  organization: string | null;
  role: ProAccessRole;
  preferredChannel: ProAccessChannel;
  wtpBand: ProAccessWtpBand;
  source: string;
  sourceTool: string | null;
  useCaseNotes: string | null;
  submitterIpHash: string | null;
  userAgent: string | null;
}

export type CreateProAccessRequestResult =
  | { status: "created"; id: number }
  | { status: "duplicate"; id: number }
  | { status: "rate_limited" };

export async function createProAccessRequest(
  db: QueryDbClient,
  input: CreateProAccessRequestInput,
): Promise<CreateProAccessRequestResult> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  if (input.submitterIpHash) {
    const [ipCountRow] = await db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(proAccessRequests)
      .where(
        and(
          eq(proAccessRequests.submitterIpHash, input.submitterIpHash),
          gte(proAccessRequests.createdAt, since),
        ),
      );
    if ((ipCountRow?.total ?? 0) >= 5) {
      return { status: "rate_limited" };
    }
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const [existing] = await db
    .select({ id: proAccessRequests.id })
    .from(proAccessRequests)
    .where(
      and(
        sql`LOWER(${proAccessRequests.email}) = ${normalizedEmail}`,
        gte(proAccessRequests.createdAt, since),
      ),
    )
    .orderBy(desc(proAccessRequests.createdAt))
    .limit(1);

  if (existing) {
    return { status: "duplicate", id: existing.id };
  }

  const [inserted] = await db
    .insert(proAccessRequests)
    .values({
      contactName: input.contactName.trim().slice(0, 120),
      email: normalizedEmail.slice(0, 160),
      organization: input.organization ? input.organization.trim().slice(0, 160) : null,
      role: input.role,
      preferredChannel: input.preferredChannel,
      wtpBand: input.wtpBand,
      source: input.source.trim().slice(0, 32) || "direct",
      sourceTool: input.sourceTool ? input.sourceTool.trim().slice(0, 64) : null,
      useCaseNotes: input.useCaseNotes ? input.useCaseNotes.trim().slice(0, 1000) : null,
      status: "new",
      submitterIpHash: input.submitterIpHash,
      userAgent: input.userAgent ? input.userAgent.trim().slice(0, 256) : null,
    })
    .returning({ id: proAccessRequests.id });

  return {
    status: "created",
    id: inserted!.id,
  };
}
