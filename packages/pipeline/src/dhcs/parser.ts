import {
  cleanNullableText,
  cleanText,
  normalizeAddress,
  normalizeCounty,
  normalizePhone,
  normalizeZip,
  parseNullableInt,
} from "@rcfe/shared";
import { parse } from "csv-parse/sync";
import { sha256Hex } from "../cache.js";
import { SchemaDriftError } from "../cdss/parser.js";

const REQUIRED_DHCS_COLUMNS = [
  "Number",
  "Legal_Name",
  "Business_Name",
  "Address",
  "City",
  "Zip_Code",
  "Phone_Number",
] as const;

export interface ParsedDhcsAlwRow {
  rosterKey: string;
  npiNumber: string;
  legalName: string | null;
  businessName: string | null;
  capacityPerPeu: number | null;
  address: string | null;
  address2: string | null;
  addressNormalized: string | null;
  city: string | null;
  county: string | null;
  zip: string | null;
  phone: string | null;
  phoneNormalized: string | null;
  lat: number | null;
  lng: number | null;
  rowHash: string;
}

function parseCoord(val: string | undefined, min: number, max: number): number | null {
  const raw = cleanText(val);
  if (!raw) return null;
  const num = Number.parseFloat(raw);
  if (!Number.isFinite(num) || num < min || num > max || num === 0) return null;
  return num;
}

export function parseDhcsAlwCsv(csvContent: string): ParsedDhcsAlwRow[] {
  const records = parse(csvContent, {
    bom: true,
    columns: true,
    relax_quotes: true,
    skip_empty_lines: true,
    trim: false,
  }) as Array<Record<string, string>>;

  if (records.length === 0) {
    throw new SchemaDriftError("DHCS ALW CSV contains no data rows.");
  }

  const firstRow = records[0]!;
  for (const col of REQUIRED_DHCS_COLUMNS) {
    if (!(col in firstRow)) {
      throw new SchemaDriftError(
        `DHCS ALW CSV schema drift: required column "${col}" is missing. Available columns: ${Object.keys(firstRow).join(", ")}`,
      );
    }
  }

  const byKey = new Map<string, ParsedDhcsAlwRow>();

  for (const row of records) {
    const npiNumber = cleanText(row["Number"]);
    if (!npiNumber) continue;

    const address = cleanNullableText(row["Address"]);
    const address2 = cleanNullableText(row["Address_2"]);
    const phone = cleanNullableText(row["Phone_Number"]);
    const lat = parseCoord(row["Latitude"] ?? row["Y"], 32, 43);
    const lng = parseCoord(row["Longitude"] ?? row["X"], -125, -114);
    const addressNormalized = address ? normalizeAddress(address) : null;
    const zip = normalizeZip(row["Zip_Code"]);
    const businessName = cleanNullableText(row["Business_Name"]);

    const rosterKey = sha256Hex(
      `${npiNumber}|${addressNormalized ?? ""}|${zip ?? ""}|${(businessName ?? "").toUpperCase()}`,
    );

    const parsed: Omit<ParsedDhcsAlwRow, "rowHash"> = {
      rosterKey,
      npiNumber,
      legalName: cleanNullableText(row["Legal_Name"]),
      businessName,
      capacityPerPeu: parseNullableInt(row["Capacity_Per_PEU"]),
      address,
      address2,
      addressNormalized,
      city: cleanNullableText(row["City"]),
      county: normalizeCounty(row["County"] ?? row["CountyName"]),
      zip,
      phone,
      phoneNormalized: normalizePhone(phone),
      lat,
      lng,
    };

    byKey.set(rosterKey, {
      ...parsed,
      rowHash: sha256Hex(JSON.stringify(parsed)),
    });
  }

  return Array.from(byKey.values());
}
