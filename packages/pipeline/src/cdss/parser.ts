import {
  buildCdssProvenanceUrl,
  buildDeterministicCitationNote,
  classifyFacilityType,
  cleanNullableText,
  cleanText,
  extractBaseSectionCode,
  lookupRegulation,
  normalizeAddress,
  normalizeCounty,
  normalizeFacilityNumber,
  normalizeLicenseStatus,
  normalizePhone,
  normalizeZip,
  parseNonNegativeInt,
  parseNullableInt,
  parseUsDate,
  type FacilityTypeCode,
  type NormalizedLicenseStatus,
} from "@rcfe/shared";
import { parse } from "csv-parse/sync";
import { sha256Hex } from "../cache.js";

export class SchemaDriftError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SchemaDriftError";
  }
}

export const EXPECTED_CDSS_HEADERS = [
  "Facility Type",
  "Facility Number",
  "Facility Name",
  "Licensee",
  "Facility Administrator",
  "Facility Telephone Number",
  "Facility Address",
  "Facility City",
  "Facility State",
  "Facility Zip",
  "County Name",
  "Regional Office",
  "Facility Capacity",
  "Facility Status",
  "License First Date",
  "Closed Date",
  "Last Visit Date",
  "Inspection Visits",
  "Complaint Visits",
  "Other Visits",
  "Total Visits",
  "Citation Numbers",
  "POC Dates",
  "All Visit Dates",
  "Inspection Visit Dates",
  "Inspect TypeA",
  "Inspect TypeB",
  "Other Visit Dates",
  "Other TypeA",
  "Other TypeB",
  "Complaint Type A",
  "Complaint Type B",
  "Total Allegations",
  "Inconclusive Allegations",
  "Substantiated Allegations",
  "Unsubstantiated Allegations",
  "Unfounded Allegations",
] as const;

export interface ParsedInspection {
  visitDate: string;
  visitCategory: "inspection" | "other" | "all_unclassified";
}

export interface ParsedCitation {
  ordinal: number;
  rawCode: string;
  baseSection: string;
  authority: string;
  pocDate: string | null;
  plainEnglishNote: string;
}

export interface ParsedComplaint {
  ordinal: number;
  complaintDate: string | null;
  substantiatedCount: number;
  inconclusiveCount: number;
  unsubstantiatedCount: number;
  unfoundedCount: number;
  typeACount: number;
  typeBCount: number;
}

export interface ParsedCdssFacility {
  cdssFacilityNumber: string;
  rawFacilityType: string | null;
  facilityType: FacilityTypeCode;
  name: string;
  licensee: string | null;
  administrator: string | null;
  phone: string | null;
  phoneNormalized: string | null;
  address: string | null;
  addressNormalized: string | null;
  city: string | null;
  county: string | null;
  state: string;
  zip: string | null;
  regionalOffice: string | null;
  capacity: number | null;
  rawLicenseStatus: string | null;
  licenseStatus: NormalizedLicenseStatus;
  licenseFirstDate: string | null;
  closedDate: string | null;
  lastVisitDate: string | null;
  inspectionVisits: number;
  complaintVisits: number;
  otherVisits: number;
  totalVisits: number;
  inspectTypeA: number;
  inspectTypeB: number;
  otherTypeA: number;
  otherTypeB: number;
  complaintTypeA: number;
  complaintTypeB: number;
  totalAllegations: number;
  inconclusiveAllegations: number;
  substantiatedAllegations: number;
  unsubstantiatedAllegations: number;
  unfoundedAllegations: number;
  sourceUrl: string;
  addressHash: string | null;
  rowHash: string;
  inspections: ParsedInspection[];
  citations: ParsedCitation[];
  complaints: ParsedComplaint[];
}

export interface ParseCdssResult {
  facilities: ParsedCdssFacility[];
  skippedRows: number;
  duplicateIdsDeduplicated: number;
}

function splitCommaDates(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((tok) => parseUsDate(tok))
    .filter((d): d is string => d !== null);
}

function parseInspections(
  allVisitDatesRaw: string | undefined,
  inspectionVisitDatesRaw: string | undefined,
  otherVisitDatesRaw: string | undefined,
): ParsedInspection[] {
  const inspections: ParsedInspection[] = [];
  const counted = new Map<string, number>();

  for (const date of splitCommaDates(inspectionVisitDatesRaw)) {
    inspections.push({ visitDate: date, visitCategory: "inspection" });
    counted.set(date, (counted.get(date) ?? 0) + 1);
  }
  for (const date of splitCommaDates(otherVisitDatesRaw)) {
    inspections.push({ visitDate: date, visitCategory: "other" });
    counted.set(date, (counted.get(date) ?? 0) + 1);
  }

  // Capture any dates listed in All Visit Dates beyond inspection + other (e.g. complaint visits)
  const remaining = new Map(counted);
  for (const date of splitCommaDates(allVisitDatesRaw)) {
    const left = remaining.get(date) ?? 0;
    if (left > 0) {
      remaining.set(date, left - 1);
    } else {
      inspections.push({ visitDate: date, visitCategory: "all_unclassified" });
    }
  }

  return inspections;
}

function parseCitations(
  citationNumbersRaw: string | undefined,
  pocDatesRaw: string | undefined,
): ParsedCitation[] {
  const codes = (citationNumbersRaw ?? "")
    .split(",")
    .map((s) => cleanText(s))
    .filter((s) => s.length > 0);

  if (codes.length === 0) return [];

  const pocDates = (pocDatesRaw ?? "")
    .split(",")
    .map((s) => parseUsDate(s));

  return codes.map((rawCode, idx) => {
    const pocDate = pocDates[idx] ?? null;
    const def = lookupRegulation(rawCode);
    return {
      ordinal: idx + 1,
      rawCode: rawCode.slice(0, 64),
      baseSection: extractBaseSectionCode(rawCode).slice(0, 32),
      authority: def.authority,
      pocDate,
      plainEnglishNote: buildDeterministicCitationNote({ rawCode, pocDate }),
    };
  });
}

/**
 * Parses the variable-width trailing complaint columns (columns 37+).
 * CDSS outputs either "No Complaints" / empty OR repeating 7-column tuples:
 * [Date, #Sub A, #Inc A, #Uns A, #Unf A, #TypeA, #TypeB]
 */
function parseTrailingComplaints(trailingCols: string[]): ParsedComplaint[] {
  if (trailingCols.length === 0) return [];
  const first = cleanText(trailingCols[0]);
  if (!first || first.toLowerCase() === "no complaints") {
    return [];
  }

  const complaints: ParsedComplaint[] = [];
  for (let i = 0; i < trailingCols.length; i += 7) {
    const dateToken = cleanText(trailingCols[i]);
    if (!dateToken || dateToken.toLowerCase() === "no complaints") continue;
    const complaintDate = parseUsDate(dateToken);
    if (!complaintDate && trailingCols.length - i < 7) continue;

    complaints.push({
      ordinal: complaints.length + 1,
      complaintDate,
      substantiatedCount: parseNonNegativeInt(trailingCols[i + 1]),
      inconclusiveCount: parseNonNegativeInt(trailingCols[i + 2]),
      unsubstantiatedCount: parseNonNegativeInt(trailingCols[i + 3]),
      unfoundedCount: parseNonNegativeInt(trailingCols[i + 4]),
      typeACount: parseNonNegativeInt(trailingCols[i + 5]),
      typeBCount: parseNonNegativeInt(trailingCols[i + 6]),
    });
  }

  return complaints;
}

export function validateCdssHeaders(headerRow: string[]): void {
  if (headerRow.length < EXPECTED_CDSS_HEADERS.length + 1) {
    throw new SchemaDriftError(
      `CDSS CSV header has ${headerRow.length} columns; expected at least ${EXPECTED_CDSS_HEADERS.length + 1}.`,
    );
  }

  for (let i = 0; i < EXPECTED_CDSS_HEADERS.length; i++) {
    const actual = cleanText(headerRow[i]);
    const expected = EXPECTED_CDSS_HEADERS[i]!;
    if (actual.toLowerCase() !== expected.toLowerCase()) {
      throw new SchemaDriftError(
        `CDSS CSV schema drift at column ${i}: expected "${expected}", got "${actual}".`,
      );
    }
  }

  const complaintCol = cleanText(headerRow[37]);
  if (!complaintCol.toLowerCase().startsWith("complaint info")) {
    throw new SchemaDriftError(
      `CDSS CSV schema drift at column 37: expected header starting with "Complaint Info", got "${complaintCol}".`,
    );
  }
}

function stripStrayWrappingQuotes(raw: string | undefined): string {
  const s = (raw ?? "").trim();
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) {
    return s.slice(1, -1);
  }
  return s;
}

export function parseCdssCsv(csvContent: string): ParseCdssResult {
  const rows = parse(csvContent, {
    bom: true,
    relax_column_count: true,
    relax_quotes: true,
    skip_empty_lines: true,
    trim: false,
  }) as string[][];

  if (rows.length < 2) {
    throw new SchemaDriftError("CDSS CSV contains no data rows.");
  }

  validateCdssHeaders(rows[0]!);

  const byId = new Map<string, ParsedCdssFacility>();
  let skippedRows = 0;
  let duplicateIdsDeduplicated = 0;

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r]!.map(stripStrayWrappingQuotes);
    const rawFacNum = cleanText(row[1]);
    if (!rawFacNum || !/\d/.test(rawFacNum)) {
      skippedRows++;
      continue;
    }

    const cdssFacilityNumber = normalizeFacilityNumber(rawFacNum);
    const rawFacilityType = cleanNullableText(row[0]) ?? "RESIDENTIAL CARE ELDERLY";
    const capacity = parseNullableInt(row[12]);
    const facilityType = classifyFacilityType(rawFacilityType, capacity);
    const rawLicenseStatus = cleanNullableText(row[13]);
    const licenseStatus = normalizeLicenseStatus(rawLicenseStatus);

    const name = cleanNullableText(row[2]) ?? `Facility ${cdssFacilityNumber}`;
    const licensee = cleanNullableText(row[3]);
    const administrator = cleanNullableText(row[4]);
    const phone = cleanNullableText(row[5]);
    const phoneNormalized = normalizePhone(phone);
    const address = cleanNullableText(row[6]);
    const addressNormalized = address ? normalizeAddress(address) : null;
    const city = cleanNullableText(row[7]);
    const state = cleanNullableText(row[8]) ?? "CA";
    const zip = normalizeZip(row[9]);
    const county = normalizeCounty(row[10]);
    const regionalOffice = cleanNullableText(row[11]);

    const licenseFirstDate = parseUsDate(row[14]);
    const closedDate = parseUsDate(row[15]);
    const lastVisitDate = parseUsDate(row[16]);

    const inspectionVisits = parseNonNegativeInt(row[17]);
    const complaintVisits = parseNonNegativeInt(row[18]);
    const otherVisits = parseNonNegativeInt(row[19]);
    const totalVisits = parseNonNegativeInt(row[20]);

    const inspectTypeA = parseNonNegativeInt(row[25]);
    const inspectTypeB = parseNonNegativeInt(row[26]);
    const otherTypeA = parseNonNegativeInt(row[28]);
    const otherTypeB = parseNonNegativeInt(row[29]);
    const complaintTypeA = parseNonNegativeInt(row[30]);
    const complaintTypeB = parseNonNegativeInt(row[31]);

    const totalAllegations = parseNonNegativeInt(row[32]);
    const inconclusiveAllegations = parseNonNegativeInt(row[33]);
    const substantiatedAllegations = parseNonNegativeInt(row[34]);
    const unsubstantiatedAllegations = parseNonNegativeInt(row[35]);
    const unfoundedAllegations = parseNonNegativeInt(row[36]);

    const inspections = parseInspections(row[23], row[24], row[27]);
    const citations = parseCitations(row[21], row[22]);
    const complaints = parseTrailingComplaints(row.slice(37));

    const addressHash = addressNormalized
      ? sha256Hex(`${addressNormalized}|${(city ?? "").toUpperCase()}|${state.toUpperCase()}|${zip ?? ""}`)
      : null;

    const hashPayload = {
      cdssFacilityNumber,
      rawFacilityType,
      name,
      licensee,
      administrator,
      phone,
      address,
      city,
      county,
      state,
      zip,
      regionalOffice,
      capacity,
      rawLicenseStatus,
      licenseFirstDate,
      closedDate,
      lastVisitDate,
      inspectionVisits,
      complaintVisits,
      otherVisits,
      totalVisits,
      inspectTypeA,
      inspectTypeB,
      otherTypeA,
      otherTypeB,
      complaintTypeA,
      complaintTypeB,
      totalAllegations,
      inconclusiveAllegations,
      substantiatedAllegations,
      unsubstantiatedAllegations,
      unfoundedAllegations,
      inspections,
      citations,
      complaints,
    };

    const parsed: ParsedCdssFacility = {
      cdssFacilityNumber,
      rawFacilityType,
      facilityType,
      name,
      licensee,
      administrator,
      phone,
      phoneNormalized,
      address,
      addressNormalized,
      city,
      county,
      state,
      zip,
      regionalOffice,
      capacity,
      rawLicenseStatus,
      licenseStatus,
      licenseFirstDate,
      closedDate,
      lastVisitDate,
      inspectionVisits,
      complaintVisits,
      otherVisits,
      totalVisits,
      inspectTypeA,
      inspectTypeB,
      otherTypeA,
      otherTypeB,
      complaintTypeA,
      complaintTypeB,
      totalAllegations,
      inconclusiveAllegations,
      substantiatedAllegations,
      unsubstantiatedAllegations,
      unfoundedAllegations,
      sourceUrl: buildCdssProvenanceUrl(cdssFacilityNumber),
      addressHash,
      rowHash: sha256Hex(JSON.stringify(hashPayload)),
      inspections,
      citations,
      complaints,
    };

    if (byId.has(cdssFacilityNumber)) {
      duplicateIdsDeduplicated++;
    }
    byId.set(cdssFacilityNumber, parsed);
  }

  return {
    facilities: Array.from(byId.values()),
    skippedRows,
    duplicateIdsDeduplicated,
  };
}
