import { normalizeCounty, normalizeZip } from "@rcfe/shared";
import { parse } from "csv-parse/sync";
import { sha256Hex } from "../cache.js";
import { SchemaDriftError } from "../cdss/parser.js";

const REQUIRED_HCAI_HEADERS = [
  "OSHPD_ID",
  "FACILITY_NAME",
  "LICENSE_CATEGORY_DESC",
  "FACILITY_STATUS_DESC",
  "ER_SERVICE_LEVEL_DESC",
  "LATITUDE",
  "LONGITUDE",
] as const;

export interface ParsedHcaiHospital {
  oshpdId: string;
  facilityName: string;
  facilityCategory: string;
  facilityLevel: string | null;
  erServiceLevel: string | null;
  hasEmergencyDept: boolean;
  totalBeds: number | null;
  address: string | null;
  city: string | null;
  county: string | null;
  zip: string | null;
  lat: number;
  lng: number;
  rowHash: string;
}

function cleanStr(val: unknown): string | null {
  if (val === undefined || val === null) return null;
  const s = String(val).replace(/\s+/g, " ").trim();
  return s.length > 0 ? s : null;
}

function parseOptionalInt(val: unknown): number | null {
  const s = cleanStr(val);
  if (!s) return null;
  const n = Number.parseInt(s.replace(/,/g, ""), 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function parseCaliforniaCoord(latRaw: unknown, lngRaw: unknown): { lat: number; lng: number } | null {
  const latStr = cleanStr(latRaw);
  const lngStr = cleanStr(lngRaw);
  if (!latStr || !lngStr) return null;
  const lat = Number.parseFloat(latStr);
  const lng = Number.parseFloat(lngStr);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < 32 || lat > 43 || lng < -125 || lng > -114) return null;
  return { lat, lng };
}

function isEmergencyDepartmentActive(erLevel: string | null): boolean {
  if (!erLevel) return false;
  const lower = erLevel.toLowerCase();
  if (lower === "none" || lower === "n/a" || lower.includes("not applicable")) {
    return false;
  }
  return lower.includes("emergency") || lower.includes("basic") || lower.includes("comprehensive") || lower.includes("standby");
}

/**
 * Parses California HCAI's official Licensed Healthcare Facility Listing CSV and
 * extracts active ("Open") General Acute Care Hospitals with valid California coordinates.
 */
export function parseHcaiHospitalsCsv(csvContent: string): {
  totalRowsRead: number;
  hospitals: ParsedHcaiHospital[];
  skippedInvalidCoords: number;
} {
  const cleanCsv = csvContent.replace(/^\uFEFF/, "");
  const records = parse(cleanCsv, {
    columns: true,
    skip_empty_lines: true,
    relax_column_count: true,
    relax_quotes: true,
    trim: true,
  }) as Array<Record<string, string>>;

  if (records.length === 0) {
    throw new SchemaDriftError("HCAI CSV contained 0 data rows.");
  }

  const headerSet = new Set(Object.keys(records[0] ?? {}));
  const missing = REQUIRED_HCAI_HEADERS.filter((h) => !headerSet.has(h));
  if (missing.length > 0) {
    throw new SchemaDriftError(`HCAI CSV missing required columns: ${missing.join(", ")}`);
  }

  const byId = new Map<string, ParsedHcaiHospital>();
  let skippedInvalidCoords = 0;

  for (const raw of records) {
    const status = (cleanStr(raw["FACILITY_STATUS_DESC"]) ?? "").toLowerCase();
    const category = cleanStr(raw["LICENSE_CATEGORY_DESC"]) ?? "";
    if (status !== "open" || category.toLowerCase() !== "general acute care hospital") {
      continue;
    }

    const oshpdId = cleanStr(raw["OSHPD_ID"]);
    const facilityName = cleanStr(raw["FACILITY_NAME"]);
    if (!oshpdId || !facilityName) continue;

    const coords = parseCaliforniaCoord(raw["LATITUDE"], raw["LONGITUDE"]);
    if (!coords) {
      skippedInvalidCoords += 1;
      continue;
    }

    const erRaw = cleanStr(raw["ER_SERVICE_LEVEL_DESC"]);
    const hasEmergencyDept = isEmergencyDepartmentActive(erRaw);
    const erServiceLevel = hasEmergencyDept ? erRaw : null;
    const facilityLevel = cleanStr(raw["FACILITY_LEVEL_DESC"]);
    const totalBeds = parseOptionalInt(raw["TOTAL_NUMBER_BEDS"]);
    const address = cleanStr(raw["DBA_ADDRESS1"]);
    const city = cleanStr(raw["DBA_CITY"]);
    const county = normalizeCounty(cleanStr(raw["COUNTY_NAME"]) ?? undefined);
    const zip = normalizeZip(cleanStr(raw["DBA_ZIP_CODE"]) ?? undefined);

    const rowHash = sha256Hex(
      JSON.stringify([
        oshpdId,
        facilityName,
        category,
        facilityLevel,
        erServiceLevel,
        hasEmergencyDept,
        totalBeds,
        address,
        city,
        county,
        zip,
        coords.lat.toFixed(6),
        coords.lng.toFixed(6),
      ]),
    );

    byId.set(oshpdId, {
      oshpdId,
      facilityName,
      facilityCategory: category,
      facilityLevel,
      erServiceLevel,
      hasEmergencyDept,
      totalBeds,
      address,
      city,
      county,
      zip,
      lat: coords.lat,
      lng: coords.lng,
      rowHash,
    });
  }

  return {
    totalRowsRead: records.length,
    hospitals: [...byId.values()],
    skippedInvalidCoords,
  };
}
