import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../..");
dotenv.config({ path: path.join(REPO_ROOT, ".env") });
dotenv.config();

const DEFAULT_CDSS_URL =
  "https://www.ccld.dss.ca.gov/transparencyapi/api/DownloadStateData?id=ResidentialElderCareFacility&GUID=5ad52196-a582-46e6-9674-8d3bd59e8deb";

const DEFAULT_DHCS_ALW_URL =
  "https://gis.dhcs.ca.gov/api/download/v1/items/c9b6f8ecdd194f46be0ea41d46b875c3/csv?layers=0";

const DEFAULT_CENSUS_URL =
  "https://geocoding.geo.census.gov/geocoder/geographies/addressbatch";

const DEFAULT_HCAI_PACKAGE_API_URL =
  "https://data.chhs.ca.gov/api/3/action/package_show?id=licensed-healthcare-facility-listing";

const DEFAULT_CENSUS_POPEST_URL =
  "https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/asrh/cc-est2025-agesex-06.csv";

const DEFAULT_CENSUS_SAIPE_URL =
  "https://www2.census.gov/programs-surveys/saipe/datasets/2024/2024-state-and-county/est24all.txt";

const DEFAULT_CDSS_DETAIL_API_BASE_URL =
  "https://www.ccld.dss.ca.gov/transparencyapi/api/FacilityDetail";

const EnvSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgres://rcfe:rcfe_local_dev@localhost:5432/rcfe_catalog"),
  CDSS_CSV_URL: z.string().url().default(DEFAULT_CDSS_URL),
  CDSS_DETAIL_API_BASE_URL: z.string().url().default(DEFAULT_CDSS_DETAIL_API_BASE_URL),
  CLINICAL_SYNC_BATCH_LIMIT: z.coerce.number().int().min(1).max(2500).default(150),
  DHCS_ALW_CSV_URL: z.string().url().default(DEFAULT_DHCS_ALW_URL),
  CENSUS_GEOCODER_URL: z.string().url().default(DEFAULT_CENSUS_URL),
  HCAI_PACKAGE_API_URL: z.string().url().default(DEFAULT_HCAI_PACKAGE_API_URL),
  HCAI_FACILITIES_CSV_URL: z
    .string()
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined)),
  CENSUS_POPEST_URL: z.string().url().default(DEFAULT_CENSUS_POPEST_URL),
  CENSUS_POPEST_YEAR: z.coerce.number().int().min(2020).max(2035).default(2025),
  CENSUS_SAIPE_URL: z.string().url().default(DEFAULT_CENSUS_SAIPE_URL),
  CENSUS_SAIPE_YEAR: z.coerce.number().int().min(2020).max(2035).default(2024),
  GEOCODE_COUNTIES: z.string().default("SACRAMENTO,PLACER"),
  DATA_CACHE_DIR: z.string().default("./data/cache"),
  USE_LOCAL_CACHE: z
    .string()
    .default("true")
    .transform((v) => v.toLowerCase() !== "false" && v !== "0"),
  CACHE_TTL_HOURS: z.coerce.number().nonnegative().default(12),
  ALERT_WEBHOOK_URL: z
    .string()
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined)),
});

export type PipelineConfig = z.infer<typeof EnvSchema> & {
  geocodeCountiesList: string[] | "ALL";
  resolvedCacheDir: string;
};

export function parseCountyFilter(raw: string): string[] | "ALL" {
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed || trimmed === "ALL" || trimmed === "*") {
    return "ALL";
  }
  return trimmed
    .split(",")
    .map((c) => c.trim().replace(/\s+COUNTY$/, ""))
    .filter((c) => c.length > 0);
}

export function loadConfig(overrides: Partial<Record<string, string>> = {}): PipelineConfig {
  const parsed = EnvSchema.parse({
    ...process.env,
    ...overrides,
  });

  return {
    ...parsed,
    geocodeCountiesList: parseCountyFilter(parsed.GEOCODE_COUNTIES),
    resolvedCacheDir: path.isAbsolute(parsed.DATA_CACHE_DIR)
      ? parsed.DATA_CACHE_DIR
      : path.resolve(REPO_ROOT, parsed.DATA_CACHE_DIR),
  };
}
