import { normalizeCounty } from "@rcfe/shared";
import { parse } from "csv-parse/sync";
import { SchemaDriftError } from "../cdss/parser.js";

const REQUIRED_POPEST_HEADERS = [
  "STATE",
  "COUNTY",
  "CTYNAME",
  "YEAR",
  "POPESTIMATE",
  "AGE65PLUS_TOT",
  "AGE7579_TOT",
  "AGE8084_TOT",
  "AGE85PLUS_TOT",
] as const;

export interface ParsedCountyPopulation {
  county: string;
  countyFips: string;
  yearCode: number;
  totalPopulation: number;
  pop65Plus: number;
  pop75Plus: number;
  pop85Plus: number;
  medianAge: string | null;
}

export interface ParsedCountyDemographics {
  county: string;
  countyFips: string;
  popVintageYear: number;
  incomeVintageYear: number | null;
  totalPopulation: number;
  pop65Plus: number;
  pop75Plus: number;
  pop85Plus: number;
  medianAge: string | null;
  medianHouseholdIncome: number | null;
}

function parseIntStrict(raw: unknown, field: string): number {
  const s = String(raw ?? "").trim().replace(/,/g, "");
  const n = Number.parseInt(s, 10);
  if (!Number.isFinite(n) || n < 0) {
    throw new SchemaDriftError(`Invalid non-negative integer for Census field "${field}": "${raw}"`);
  }
  return n;
}

/**
 * Parses official US Census County Characteristics Resident Population Estimates CSV
 * (`cc-est2025-agesex-06.csv`), selecting the latest YEAR code per California county.
 */
export function parseCensusPopEstCsv(csvContent: string): ParsedCountyPopulation[] {
  const cleanCsv = csvContent.replace(/^\uFEFF/, "");
  const records = parse(cleanCsv, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Array<Record<string, string>>;

  if (records.length === 0) {
    throw new SchemaDriftError("Census PopEst CSV contained 0 rows.");
  }

  const headerSet = new Set(Object.keys(records[0] ?? {}));
  const missing = REQUIRED_POPEST_HEADERS.filter((h) => !headerSet.has(h));
  if (missing.length > 0) {
    throw new SchemaDriftError(`Census PopEst CSV missing required columns: ${missing.join(", ")}`);
  }

  const latestByFips = new Map<string, ParsedCountyPopulation>();

  for (const row of records) {
    const state = String(row["STATE"] ?? "").trim().padStart(2, "0");
    const countyCode = String(row["COUNTY"] ?? "").trim().padStart(3, "0");
    if (state !== "06" || countyCode === "000") continue;

    const yearCode = parseIntStrict(row["YEAR"], "YEAR");
    const countyFips = `${state}${countyCode}`;
    const prev = latestByFips.get(countyFips);
    if (prev && prev.yearCode >= yearCode) continue;

    const rawName = String(row["CTYNAME"] ?? "").trim();
    const county = normalizeCounty(rawName);
    if (!county) continue;

    const totalPopulation = parseIntStrict(row["POPESTIMATE"], "POPESTIMATE");
    const pop65Plus = parseIntStrict(row["AGE65PLUS_TOT"], "AGE65PLUS_TOT");
    const age7579 = parseIntStrict(row["AGE7579_TOT"], "AGE7579_TOT");
    const age8084 = parseIntStrict(row["AGE8084_TOT"], "AGE8084_TOT");
    const pop85Plus = parseIntStrict(row["AGE85PLUS_TOT"], "AGE85PLUS_TOT");
    const pop75Plus = age7579 + age8084 + pop85Plus;

    const medAgeRaw = String(row["MEDIAN_AGE_TOT"] ?? "").trim();
    const medAgeNum = Number.parseFloat(medAgeRaw);
    const medianAge = Number.isFinite(medAgeNum) ? medAgeNum.toFixed(1) : null;

    latestByFips.set(countyFips, {
      county,
      countyFips,
      yearCode,
      totalPopulation,
      pop65Plus,
      pop75Plus,
      pop85Plus,
      medianAge,
    });
  }

  const results = [...latestByFips.values()].sort((a, b) => a.county.localeCompare(b.county));
  if (results.length !== 58) {
    throw new SchemaDriftError(
      `Expected 58 California counties in Census PopEst CSV, found ${results.length}.`,
    );
  }
  return results;
}

/**
 * Parses official US Census SAIPE State & County fixed-width text file (`est24all.txt`)
 * and returns a map of 5-digit California county FIPS -> median household income (USD).
 */
export function parseCensusSaipeIncomeTxt(txtContent: string): Map<string, number> {
  const byFips = new Map<string, number>();

  for (const line of txtContent.split(/\r?\n/)) {
    if (line.length < 145) continue;
    const state = line.slice(0, 2).trim().padStart(2, "0");
    if (state !== "06") continue;

    const countyNum = Number.parseInt(line.slice(3, 6).trim(), 10);
    if (!Number.isFinite(countyNum) || countyNum <= 0) continue; // skip statewide row (0)

    const countyFips = `06${String(countyNum).padStart(3, "0")}`;
    // Official SAIPE fixed-width layout: columns 134-139 (1-based) = Median Household Income
    const fixedIncomeStr = line.slice(133, 140).trim();
    let income = Number.parseInt(fixedIncomeStr, 10);
    if (!Number.isFinite(income) || income < 15_000 || income > 500_000) {
      // Fallback: whitespace token index 20
      const tokens = line.trim().split(/\s+/);
      income = Number.parseInt(tokens[20] ?? "", 10);
    }

    if (Number.isFinite(income) && income >= 15_000 && income <= 500_000) {
      byFips.set(countyFips, income);
    }
  }

  if (byFips.size !== 58) {
    throw new SchemaDriftError(
      `Expected 58 California counties in Census SAIPE income file, found ${byFips.size}.`,
    );
  }

  return byFips;
}

export function mergeCountyDemographics(params: {
  populations: ReadonlyArray<ParsedCountyPopulation>;
  incomeByFips: ReadonlyMap<string, number>;
  popVintageYear: number;
  incomeVintageYear: number | null;
}): ParsedCountyDemographics[] {
  return params.populations.map((p) => ({
    county: p.county,
    countyFips: p.countyFips,
    popVintageYear: params.popVintageYear,
    incomeVintageYear: params.incomeByFips.has(p.countyFips) ? params.incomeVintageYear : null,
    totalPopulation: p.totalPopulation,
    pop65Plus: p.pop65Plus,
    pop75Plus: p.pop75Plus,
    pop85Plus: p.pop85Plus,
    medianAge: p.medianAge,
    medianHouseholdIncome: params.incomeByFips.get(p.countyFips) ?? null,
  }));
}
