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

export interface RcfeRepository {
  searchFacilitiesPage(filter: FacilitySearchFilter): Promise<FacilitySearchPage>;
  getCanonicalFacilityByNumber(cdssFacilityNumber: string): Promise<CanonicalFacility | null>;
  getDetailedFacilityProfile(cdssFacilityNumber: string): Promise<DetailedFacilityProfile | null>;
  compareFacilities(ids: ReadonlyArray<string>): Promise<FacilityComparisonResult>;
  getCountyCatalogSummary(county?: string): Promise<CountyCatalogSummary>;
}

export function createPostgresRcfeRepository(db: DbClient): RcfeRepository {
  return {
    searchFacilitiesPage: (filter) => searchFacilitiesPage(db, filter),
    getCanonicalFacilityByNumber: (id) => getCanonicalFacilityByNumber(db, id),
    getDetailedFacilityProfile: (id) => getDetailedFacilityProfile(db, id),
    compareFacilities: (ids) => compareFacilities(db, ids),
    getCountyCatalogSummary: (county) => getCountyCatalogSummary(db, county),
  };
}
