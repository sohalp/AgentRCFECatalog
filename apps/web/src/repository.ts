import {
  compareFacilities,
  countAllFacilities,
  createFacilityClaimRequest,
  createProAccessRequest,
  getCanonicalFacilityByNumber,
  getCityCatalogSummaryBySlug,
  getCountyCatalogSummary,
  getDataSourcesLedger,
  getDetailedFacilityProfile,
  getPeerBenchmarkTable,
  getRecentFacilityChanges,
  getStatewideInsights,
  listActiveCities,
  listFacilitySitemapPage,
  listGeocodedMapPoints,
  listNearbyGeocodedPeers,
  rankCountyMarkets,
  searchFacilitiesPage,
  searchOperatorPortfolio,
  type ChangeFeedEventFilter,
  type ChangeTransitionFocus,
  type CityCatalogSummary,
  type CityDirectoryRow,
  type CountyCatalogSummary,
  type CountyDemographicsRecord,
  type CountyMarketAnalysisResult,
  type CountyMarketRankBy,
  type CreateFacilityClaimInput,
  type CreateFacilityClaimResult,
  type CreateProAccessRequestInput,
  type CreateProAccessRequestResult,
  type DataSourcesLedger,
  type DetailedFacilityProfile,
  type FacilityChangeFeedResult,
  type FacilityComparisonResult,
  type FacilitySearchFilter,
  type FacilitySearchPage,
  type MapPointRecord,
  type MapPointsQueryOptions,
  type OperatorPortfolioSearchResult,
  type PeerBenchmarkTable,
  type QueryDbClient,
  type StatewideInsightsSnapshot,
} from "@rcfe/db/queries";
import { countyDemographics, facilities } from "@rcfe/db/schema";
import type { CanonicalFacility } from "@rcfe/shared";
import { desc, sql } from "drizzle-orm";

export interface CountyDirectoryEntry {
  county: string;
  slug: string;
  total: number;
  licensed: number;
  licensedBeds: number;
  alwLicensed: number;
  zeroTypeALicensed: number;
  demographics?: CountyDemographicsRecord | null;
}

export interface WebRepository {
  searchFacilitiesPage(filter: FacilitySearchFilter): Promise<FacilitySearchPage>;
  getCanonicalFacilityByNumber(cdssFacilityNumber: string): Promise<CanonicalFacility | null>;
  getDetailedFacilityProfile(cdssFacilityNumber: string): Promise<DetailedFacilityProfile | null>;
  compareFacilities(ids: ReadonlyArray<string>): Promise<FacilityComparisonResult>;
  getCountyCatalogSummary(county?: string): Promise<CountyCatalogSummary>;
  getStatewideInsights(): Promise<StatewideInsightsSnapshot>;
  getPeerBenchmarkTable(): Promise<PeerBenchmarkTable>;
  getDataSourcesLedger?(): Promise<DataSourcesLedger>;
  getRecentFacilityChanges?(options?: {
    county?: string;
    eventFilter?: ChangeFeedEventFilter;
    transitionFocus?: ChangeTransitionFocus;
    days?: number;
    limit?: number;
  }): Promise<FacilityChangeFeedResult>;
  searchOperatorPortfolio?(options: {
    licenseeQuery?: string;
    cdssFacilityNumber?: string;
    includeClosed?: boolean;
    limit?: number;
  }): Promise<OperatorPortfolioSearchResult | null>;
  rankCountyMarkets?(options?: {
    counties?: string[];
    rankBy?: CountyMarketRankBy;
    minSenior75PlusPop?: number;
    limit?: number;
  }): Promise<CountyMarketAnalysisResult>;
  listTopCounties(limit?: number): Promise<CountyDirectoryEntry[]>;
  listActiveCities(limit?: number): Promise<CityDirectoryRow[]>;
  getCityCatalogSummaryBySlug(slug: string): Promise<CityCatalogSummary | null>;
  countAllFacilities(): Promise<number>;
  listFacilitySitemapPage(
    pageIndex: number,
    pageSize?: number,
  ): Promise<Array<{ cdssFacilityNumber: string; updatedAt: Date; licenseStatus?: string }>>;
  createFacilityClaimRequest?(
    input: CreateFacilityClaimInput,
  ): Promise<CreateFacilityClaimResult>;
  createProAccessRequest?(
    input: CreateProAccessRequestInput,
  ): Promise<CreateProAccessRequestResult>;
  listGeocodedMapPoints?(options?: MapPointsQueryOptions): Promise<MapPointRecord[]>;
  listNearbyGeocodedPeers?(
    excludeFacilityNumber: string,
    lat: number,
    lng: number,
    radiusMiles?: number,
    limit?: number,
  ): Promise<MapPointRecord[]>;
}

export function countyToSlug(county: string): string {
  return county.trim().toLowerCase().replace(/\s+/g, "-");
}

export function slugToCounty(slug: string): string {
  return slug.trim().replace(/-/g, " ").toUpperCase();
}

export function formatCityDisplayName(upperCity: string): string {
  return upperCity
    .trim()
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

interface TtlCacheEntry<T> {
  value: T;
  expiresAt: number;
}

function createBoundedTtlCache<T>(ttlMs: number, maxEntries = 64) {
  const store = new Map<string, TtlCacheEntry<T>>();
  return async (key: string, loader: () => Promise<T>): Promise<T> => {
    if (ttlMs <= 0) return loader();
    const now = Date.now();
    const hit = store.get(key);
    if (hit && hit.expiresAt > now) {
      return hit.value;
    }
    const value = await loader();
    if (store.size >= maxEntries) {
      const oldestKey = store.keys().next().value;
      if (oldestKey !== undefined) store.delete(oldestKey);
    }
    store.set(key, { value, expiresAt: now + ttlMs });
    return value;
  };
}

export function createPostgresWebRepository(
  db: QueryDbClient,
  options: { summaryCacheTtlMs?: number } = {},
): WebRepository {
  // CDSS sync runs once daily; caching low-cardinality catalog aggregates for 15 min
  // cuts redundant full-table aggregate queries on /, /guides, /llms.txt, and /cities.
  const ttlMs = options.summaryCacheTtlMs ?? 15 * 60 * 1000;
  const cachedCountySummary = createBoundedTtlCache<CountyCatalogSummary>(ttlMs, 64);
  const cachedStatewideInsights = createBoundedTtlCache<StatewideInsightsSnapshot>(ttlMs, 2);
  const cachedPeerBenchmarks = createBoundedTtlCache<PeerBenchmarkTable>(ttlMs, 2);
  const cachedDataSourcesLedger = createBoundedTtlCache<DataSourcesLedger>(ttlMs, 2);
  const cachedRecentChanges = createBoundedTtlCache<FacilityChangeFeedResult>(ttlMs, 32);
  const cachedCountyMarkets = createBoundedTtlCache<CountyMarketAnalysisResult>(ttlMs, 32);
  const cachedActiveCities = createBoundedTtlCache<CityDirectoryRow[]>(ttlMs, 4);
  const cachedTopCounties = createBoundedTtlCache<CountyDirectoryEntry[]>(ttlMs, 4);
  const cachedFacilityCount = createBoundedTtlCache<number>(ttlMs, 2);
  const cachedMapPoints = createBoundedTtlCache<MapPointRecord[]>(ttlMs, 16);

  return {
    searchFacilitiesPage: (filter) => searchFacilitiesPage(db, filter),
    getCanonicalFacilityByNumber: (id) => getCanonicalFacilityByNumber(db, id),
    getDetailedFacilityProfile: (id) => getDetailedFacilityProfile(db, id),
    compareFacilities: (ids) => compareFacilities(db, ids),
    getCountyCatalogSummary: (county) => {
      const key = county ? county.trim().toUpperCase() : "__STATEWIDE__";
      return cachedCountySummary(key, () => getCountyCatalogSummary(db, county));
    },
    getStatewideInsights: () => cachedStatewideInsights("statewide", () => getStatewideInsights(db)),
    getPeerBenchmarkTable: () => cachedPeerBenchmarks("peers", () => getPeerBenchmarkTable(db)),
    getDataSourcesLedger: () => cachedDataSourcesLedger("sources", () => getDataSourcesLedger(db)),
    getRecentFacilityChanges: (options = {}) => {
      const key = [
        options.county?.trim().toUpperCase() ?? "ALL",
        options.eventFilter ?? "all",
        options.transitionFocus ?? "any",
        String(options.days ?? 30),
        String(options.limit ?? 60),
      ].join("|");
      return cachedRecentChanges(key, () => getRecentFacilityChanges(db, options));
    },
    searchOperatorPortfolio: (options) => searchOperatorPortfolio(db, options),
    rankCountyMarkets: (options = {}) => {
      const countiesKey = (options.counties ?? [])
        .map((c) => c.trim().toUpperCase())
        .sort()
        .join(",");
      const key = [
        countiesKey || "ALL",
        options.rankBy ?? "underserved_beds_per_1k_75_plus",
        String(options.minSenior75PlusPop ?? 5000),
        String(options.limit ?? 10),
      ].join("|");
      return cachedCountyMarkets(key, () => rankCountyMarkets(db, options));
    },
    listActiveCities: (limit = 1000) =>
      cachedActiveCities(String(limit), () => listActiveCities(db, limit)),
    getCityCatalogSummaryBySlug: (slug) => getCityCatalogSummaryBySlug(db, slug),
    countAllFacilities: () => cachedFacilityCount("all", () => countAllFacilities(db)),
    listFacilitySitemapPage: (pageIndex, pageSize = 2000) =>
      listFacilitySitemapPage(db, pageIndex, pageSize),
    createFacilityClaimRequest: (input) => createFacilityClaimRequest(db, input),
    createProAccessRequest: (input) => createProAccessRequest(db, input),
    listGeocodedMapPoints: (options = {}) => {
      const key = [
        options.scope ?? "active",
        options.county?.trim().toUpperCase() ?? "",
        options.city?.trim().toUpperCase() ?? "",
        String(options.limit ?? 15000),
      ].join("|");
      return cachedMapPoints(key, () => listGeocodedMapPoints(db, options));
    },
    listNearbyGeocodedPeers: (excludeFacilityNumber, lat, lng, radiusMiles = 5, limit = 12) =>
      listNearbyGeocodedPeers(db, excludeFacilityNumber, lat, lng, radiusMiles, limit),
    listTopCounties: (limit = 58) =>
      cachedTopCounties(String(limit), async () => {
        const [rows, demoRows] = await Promise.all([
          db
            .select({
              county: sql<string>`UPPER(TRIM(${facilities.county}))`,
              total: sql<number>`COUNT(*)::int`,
              licensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')::int`,
              licensedBeds: sql<number>`COALESCE(SUM(${facilities.capacity}) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.capacity} > 0), 0)::int`,
              alwLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.acceptsAlwMediCal} = true)::int`,
              zeroTypeALicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND (${facilities.inspectTypeA} + ${facilities.otherTypeA} + ${facilities.complaintTypeA}) = 0)::int`,
            })
            .from(facilities)
            .where(sql`${facilities.county} IS NOT NULL AND UPPER(TRIM(${facilities.county})) <> 'OUT-OF-STATE'`)
            .groupBy(sql`UPPER(TRIM(${facilities.county}))`)
            .orderBy(desc(sql`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')`))
            .limit(limit),
          db
            .select()
            .from(countyDemographics)
            .catch(() => []),
        ]);

        const demoByCounty = new Map(demoRows.map((d) => [d.county, d]));

        return rows.map((r) => {
          const d = demoByCounty.get(r.county);
          const demographics: CountyDemographicsRecord | null = d
            ? {
                county: d.county,
                countyFips: d.countyFips,
                popVintageYear: d.popVintageYear,
                incomeVintageYear: d.incomeVintageYear ?? null,
                totalPopulation: d.totalPopulation,
                pop65Plus: d.pop65Plus,
                pop75Plus: d.pop75Plus,
                pop85Plus: d.pop85Plus,
                medianAge: d.medianAge !== null ? Number(d.medianAge) : null,
                medianHouseholdIncome: d.medianHouseholdIncome ?? null,
                bedsPer1kSeniors75Plus:
                  d.pop75Plus > 0 ? Number(((r.licensedBeds / d.pop75Plus) * 1000).toFixed(1)) : null,
                senior75PlusSharePct:
                  d.totalPopulation > 0 ? Number(((d.pop75Plus / d.totalPopulation) * 100).toFixed(1)) : null,
              }
            : null;
          return {
            county: r.county,
            slug: countyToSlug(r.county),
            total: r.total,
            licensed: r.licensed,
            licensedBeds: r.licensedBeds,
            alwLicensed: r.alwLicensed,
            zeroTypeALicensed: r.zeroTypeALicensed,
            demographics,
          };
        });
      }),
  };
}
