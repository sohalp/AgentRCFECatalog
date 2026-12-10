import {
  compareFacilities,
  countAllFacilities,
  getCanonicalFacilityByNumber,
  getCityCatalogSummaryBySlug,
  getCountyCatalogSummary,
  getDetailedFacilityProfile,
  listActiveCities,
  listFacilitySitemapPage,
  searchFacilitiesPage,
  type CityCatalogSummary,
  type CityDirectoryRow,
  type CountyCatalogSummary,
  type DetailedFacilityProfile,
  type FacilityComparisonResult,
  type FacilitySearchFilter,
  type FacilitySearchPage,
  type QueryDbClient,
} from "@rcfe/db/queries";
import { facilities } from "@rcfe/db/schema";
import type { CanonicalFacility } from "@rcfe/shared";
import { desc, sql } from "drizzle-orm";

export interface CountyDirectoryEntry {
  county: string;
  slug: string;
  total: number;
  licensed: number;
  alwLicensed: number;
}

export interface WebRepository {
  searchFacilitiesPage(filter: FacilitySearchFilter): Promise<FacilitySearchPage>;
  getCanonicalFacilityByNumber(cdssFacilityNumber: string): Promise<CanonicalFacility | null>;
  getDetailedFacilityProfile(cdssFacilityNumber: string): Promise<DetailedFacilityProfile | null>;
  compareFacilities(ids: ReadonlyArray<string>): Promise<FacilityComparisonResult>;
  getCountyCatalogSummary(county?: string): Promise<CountyCatalogSummary>;
  listTopCounties(limit?: number): Promise<CountyDirectoryEntry[]>;
  listActiveCities(limit?: number): Promise<CityDirectoryRow[]>;
  getCityCatalogSummaryBySlug(slug: string): Promise<CityCatalogSummary | null>;
  countAllFacilities(): Promise<number>;
  listFacilitySitemapPage(
    pageIndex: number,
    pageSize?: number,
  ): Promise<Array<{ cdssFacilityNumber: string; updatedAt: Date }>>;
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

export function createPostgresWebRepository(db: QueryDbClient): WebRepository {
  return {
    searchFacilitiesPage: (filter) => searchFacilitiesPage(db, filter),
    getCanonicalFacilityByNumber: (id) => getCanonicalFacilityByNumber(db, id),
    getDetailedFacilityProfile: (id) => getDetailedFacilityProfile(db, id),
    compareFacilities: (ids) => compareFacilities(db, ids),
    getCountyCatalogSummary: (county) => getCountyCatalogSummary(db, county),
    listActiveCities: (limit = 1000) => listActiveCities(db, limit),
    getCityCatalogSummaryBySlug: (slug) => getCityCatalogSummaryBySlug(db, slug),
    countAllFacilities: () => countAllFacilities(db),
    listFacilitySitemapPage: (pageIndex, pageSize = 2000) =>
      listFacilitySitemapPage(db, pageIndex, pageSize),
    async listTopCounties(limit = 58) {
      const rows = await db
        .select({
          county: facilities.county,
          total: sql<number>`COUNT(*)::int`,
          licensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')::int`,
          alwLicensed: sql<number>`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed' AND ${facilities.acceptsAlwMediCal} = true)::int`,
        })
        .from(facilities)
        .where(sql`${facilities.county} IS NOT NULL`)
        .groupBy(facilities.county)
        .orderBy(desc(sql`COUNT(*) FILTER (WHERE ${facilities.licenseStatus} = 'Licensed')`))
        .limit(limit);

      return rows
        .filter((r): r is typeof r & { county: string } => r.county !== null)
        .map((r) => ({
          county: r.county,
          slug: countyToSlug(r.county),
          total: r.total,
          licensed: r.licensed,
          alwLicensed: r.alwLicensed,
        }));
    },
  };
}
