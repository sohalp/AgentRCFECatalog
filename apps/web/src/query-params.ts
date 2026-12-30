import type { FacilitySearchFilter, FacilitySortBy } from "@rcfe/db";
import { FacilityTypeSchema, LicenseStatusSchema } from "@rcfe/shared";
import { z } from "zod";

const OptionalNumber = z.preprocess((val) => {
  if (val === undefined || val === null || val === "") return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? n : val;
}, z.number().optional());

const OptionalInt = z.preprocess((val) => {
  if (val === undefined || val === null || val === "") return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? n : val;
}, z.number().int().optional());

const OptionalBool = z.preprocess((val) => {
  if (val === undefined || val === null || val === "") return undefined;
  if (typeof val === "boolean") return val;
  const s = String(val).toLowerCase();
  if (s === "true" || s === "1" || s === "on" || s === "yes") return true;
  if (s === "false" || s === "0" || s === "no") return false;
  return val;
}, z.boolean().optional());

const OptionalNonEmptyString = z.preprocess((val) => {
  if (val === undefined || val === null) return undefined;
  const s = String(val).trim();
  return s.length > 0 ? s : undefined;
}, z.string().max(120, "Search input must be 120 characters or fewer").optional());

export const SearchQueryParamsSchema = z
  .object({
    q: OptionalNonEmptyString,
    query: OptionalNonEmptyString,
    county: OptionalNonEmptyString,
    city: OptionalNonEmptyString,
    zip: z.preprocess((val) => {
      if (val === undefined || val === null) return undefined;
      const s = String(val).trim();
      return s.length > 0 ? s : undefined;
    }, z.string().regex(/^\d{5}(-\d{4})?$/, "ZIP must be 5 digits").optional()),
    lat: OptionalNumber.refine((v) => v === undefined || (v >= 32 && v <= 43), {
      message: "Latitude must be within California (32 to 43)",
    }),
    lng: OptionalNumber.refine((v) => v === undefined || (v >= -125 && v <= -114), {
      message: "Longitude must be within California (-125 to -114)",
    }),
    radius_miles: OptionalNumber.refine((v) => v === undefined || (v > 0 && v <= 100), {
      message: "radius_miles must be between 0 and 100",
    }),
    facility_type: z.preprocess((val) => {
      if (!val || val === "ALL") return undefined;
      return val;
    }, FacilityTypeSchema.optional()),
    license_status: z.preprocess((val) => {
      if (!val) return "Licensed";
      return val;
    }, z.union([LicenseStatusSchema, z.literal("ALL")])),
    min_capacity: OptionalInt.refine((v) => v === undefined || v >= 0, {
      message: "min_capacity must be >= 0",
    }),
    max_capacity: OptionalInt.refine((v) => v === undefined || v >= 1, {
      message: "max_capacity must be >= 1",
    }),
    alw_only: OptionalBool,
    zero_type_a: OptionalBool,
    max_type_b: OptionalInt.refine((v) => v === undefined || v >= 0, {
      message: "max_type_b must be >= 0",
    }),
    dementia_only: OptionalBool,
    hospice_only: OptionalBool,
    non_ambulatory_only: OptionalBool,
    sort_by: z.preprocess((val) => {
      if (!val) return undefined;
      return val;
    }, z.enum(["distance", "cleanest_compliance", "capacity_asc", "capacity_desc", "name"]).optional()),
    limit: OptionalInt.refine((v) => v === undefined || (v >= 1 && v <= 50), {
      message: "limit must be between 1 and 50",
    }),
    offset: OptionalInt.refine((v) => v === undefined || (v >= 0 && v <= 10000), {
      message: "offset must be between 0 and 10000",
    }),
  })
  .superRefine((data, ctx) => {
    if ((data.lat !== undefined) !== (data.lng !== undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Both lat and lng must be provided together",
        path: ["lat"],
      });
    }
    if (data.lat !== undefined && data.radius_miles === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "radius_miles is required when searching by lat and lng",
        path: ["radius_miles"],
      });
    }
  });

export type ParsedSearchQuery = z.infer<typeof SearchQueryParamsSchema>;

export function toFacilitySearchFilter(parsed: ParsedSearchQuery): FacilitySearchFilter {
  return {
    query: parsed.q ?? parsed.query,
    county: parsed.county,
    city: parsed.city,
    zip: parsed.zip,
    lat: parsed.lat,
    lng: parsed.lng,
    radiusMiles: parsed.radius_miles,
    facilityType: parsed.facility_type,
    licenseStatus: parsed.license_status,
    minCapacity: parsed.min_capacity,
    maxCapacity: parsed.max_capacity,
    alwOnly: parsed.alw_only,
    zeroTypeA: parsed.zero_type_a,
    maxTypeB: parsed.max_type_b,
    dementiaOnly: parsed.dementia_only,
    hospiceOnly: parsed.hospice_only,
    nonAmbulatoryOnly: parsed.non_ambulatory_only,
    sortBy: parsed.sort_by as FacilitySortBy | undefined,
    limit: parsed.limit ?? 20,
    offset: parsed.offset ?? 0,
  };
}
