import {
  compareFacilities,
  getCanonicalFacilityByNumber,
  getCountyCatalogSummary,
  getDetailedFacilityProfile,
  getRecentFacilityChanges,
  rankCountyMarkets,
  searchFacilitiesPage,
  searchOperatorPortfolio,
  type ChangeFeedEventFilter,
  type ChangeTransitionFocus,
  type CountyCatalogSummary,
  type CountyMarketAnalysisResult,
  type CountyMarketRankBy,
  type DbClient,
  type DetailedFacilityProfile,
  type FacilityChangeFeedResult,
  type FacilityComparisonResult,
  type FacilitySearchFilter,
  type FacilitySearchPage,
  type OperatorPortfolioSearchResult,
} from "@rcfe/db";
import type { CanonicalFacility } from "@rcfe/shared";

export interface RcfeRepository {
  searchFacilitiesPage(filter: FacilitySearchFilter): Promise<FacilitySearchPage>;
  getCanonicalFacilityByNumber(cdssFacilityNumber: string): Promise<CanonicalFacility | null>;
  getDetailedFacilityProfile(cdssFacilityNumber: string): Promise<DetailedFacilityProfile | null>;
  compareFacilities(ids: ReadonlyArray<string>): Promise<FacilityComparisonResult>;
  getCountyCatalogSummary(county?: string): Promise<CountyCatalogSummary>;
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
}

export function createPostgresRcfeRepository(db: DbClient): RcfeRepository {
  return {
    searchFacilitiesPage: (filter) => searchFacilitiesPage(db, filter),
    getCanonicalFacilityByNumber: (id) => getCanonicalFacilityByNumber(db, id),
    getDetailedFacilityProfile: (id) => getDetailedFacilityProfile(db, id),
    compareFacilities: (ids) => compareFacilities(db, ids),
    getCountyCatalogSummary: (county) => getCountyCatalogSummary(db, county),
    getRecentFacilityChanges: (options) => getRecentFacilityChanges(db, options),
    searchOperatorPortfolio: (options) => searchOperatorPortfolio(db, options),
    rankCountyMarkets: (options) => rankCountyMarkets(db, options),
  };
}
