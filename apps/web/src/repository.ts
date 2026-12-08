import {
  compareFacilities,
  getCanonicalFacilityByNumber,
  getCountyCatalogSummary,
  getDetailedFacilityProfile,
  searchFacilitiesPage,
  type CountyCatalogSummary,
  type DbClient,
  type DetailedFacilityProfile,
  type FacilityComparisonResult,
  type FacilitySearchFilter,
  type FacilitySearchPage,
} from "@rcfe/db";
import type { CanonicalFacility } from "@rcfe/shared";
import { facilities } from "@rcfe/db";
import { desc, eq, sql } from "drizzle-orm";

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
}

export function countyToSlug(county: string): string {
  return county.trim().toLowerCase().replace(/\s+/g, "-");
}

export function slugToCounty(slug: string): string {
  return slug.trim().replace(/-/g, " ").toUpperCase();
}

export function createPostgresWebRepository(db: DbClient): WebRepository {
  return {
    searchFacilitiesPage: (filter) => searchFacilitiesPage(db, filter),
    getCanonicalFacilityByNumber: (id) => getCanonicalFacilityByNumber(db, id),
    getDetailedFacilityProfile: (id) => getDetailedFacilityProfile(db, id),
    compareFacilities: (ids) => compareFacilities(db, ids),
    getCountyCatalogSummary: (county) => getCountyCatalogSummary(db, county),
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
