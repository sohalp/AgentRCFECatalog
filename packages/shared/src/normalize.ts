export type NormalizedLicenseStatus =
  | "Licensed"
  | "Pending"
  | "Closed"
  | "Probation"
  | "Unlicensed"
  | "Unknown";

export type FacilityTypeCode =
  | "RCFE_SMALL_BOARD_AND_CARE"
  | "RCFE_ASSISTED_LIVING"
  | "RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY";

const STREET_ABBREVIATIONS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bSTREET\b/g, "ST"],
  [/\bAVENUE\b/g, "AVE"],
  [/\bBOULEVARD\b/g, "BLVD"],
  [/\bDRIVE\b/g, "DR"],
  [/\bROAD\b/g, "RD"],
  [/\bLANE\b/g, "LN"],
  [/\bCOURT\b/g, "CT"],
  [/\bCIRCLE\b/g, "CIR"],
  [/\bPLACE\b/g, "PL"],
  [/\bPARKWAY\b/g, "PKWY"],
  [/\bTERRACE\b/g, "TER"],
  [/\bTRAIL\b/g, "TRL"],
  [/\bNORTH\b/g, "N"],
  [/\bSOUTH\b/g, "S"],
  [/\bEAST\b/g, "E"],
  [/\bWEST\b/g, "W"],
  [/\bSUITE\b/g, "STE"],
  [/\bAPARTMENT\b/g, "APT"],
];

export function cleanText(value: string | null | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

export function cleanNullableText(value: string | null | undefined): string | null {
  const cleaned = cleanText(value);
  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeAddress(value: string | null | undefined): string {
  let out = cleanText(value).toUpperCase().replace(/[.,#]/g, " ");
  out = out.replace(/\s+/g, " ").trim();
  for (const [pattern, replacement] of STREET_ABBREVIATIONS) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s+/g, " ").trim();
}

export function normalizePhone(value: string | null | undefined): string | null {
  const digits = (value ?? "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) {
    return digits.slice(1);
  }
  if (digits.length === 10) {
    return digits;
  }
  return null;
}

export function normalizeZip(value: string | null | undefined): string | null {
  const digits = (value ?? "").replace(/\D/g, "");
  if (digits.length >= 5) {
    return digits.slice(0, 5);
  }
  return null;
}

export function normalizeCounty(value: string | null | undefined): string | null {
  const cleaned = cleanText(value).toUpperCase().replace(/\s+COUNTY$/, "");
  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeFacilityNumber(value: string | null | undefined): string {
  return (value ?? "").replace(/\D/g, "").padStart(9, "0").slice(-9);
}

/**
 * Parses US date strings like "5/20/2010" or "05/06/2026" into ISO "YYYY-MM-DD".
 * Returns null if blank or invalid.
 */
export function parseUsDate(value: string | null | undefined): string | null {
  const raw = cleanText(value);
  if (!raw) return null;

  // Already ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  const match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;

  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) {
    return null;
  }

  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

export function parseNonNegativeInt(value: string | null | undefined): number {
  const raw = cleanText(value);
  if (!raw) return 0;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function parseNullableInt(value: string | null | undefined): number | null {
  const raw = cleanText(value);
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeLicenseStatus(rawStatus: string | null | undefined): NormalizedLicenseStatus {
  const upper = cleanText(rawStatus).toUpperCase();
  if (upper === "LICENSED") return "Licensed";
  if (upper === "PENDING") return "Pending";
  if (upper === "CLOSED" || upper === "INACTIVE") return "Closed";
  if (upper.includes("PROBATION")) return "Probation";
  if (upper.includes("UNLICENSED")) return "Unlicensed";
  return "Unknown";
}

export function classifyFacilityType(
  rawFacilityType: string | null | undefined,
  capacity: number | null,
): FacilityTypeCode {
  const upper = cleanText(rawFacilityType).toUpperCase();
  if (upper.includes("CONTINUING CARE")) {
    return "RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY";
  }
  if (capacity !== null && capacity > 0 && capacity <= 6) {
    return "RCFE_SMALL_BOARD_AND_CARE";
  }
  return "RCFE_ASSISTED_LIVING";
}

export function buildCdssProvenanceUrl(cdssFacilityNumber: string): string {
  return `https://www.ccld.dss.ca.gov/carefacilitysearch/FacDetail/${cdssFacilityNumber}`;
}

/**
 * California H&S Code § 1569.47 & Federal Anti-Kickback compliance check:
 * Never allow paid lead routing for non-Licensed facilities or Medi-Cal ALW placements.
 */
export function isPaidLeadRoutingEligible(params: {
  licenseStatus: NormalizedLicenseStatus;
  acceptsAlwMediCal: boolean;
}): boolean {
  return params.licenseStatus === "Licensed" && !params.acceptsAlwMediCal;
}
