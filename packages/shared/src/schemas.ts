import { z } from "zod";

export const LicenseStatusSchema = z.enum([
  "Licensed",
  "Pending",
  "Closed",
  "Probation",
  "Unlicensed",
  "Unknown",
]);

export const FacilityTypeSchema = z.enum([
  "RCFE_SMALL_BOARD_AND_CARE",
  "RCFE_ASSISTED_LIVING",
  "RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY",
]);

export const FacilityLocationSchema = z.object({
  address: z.string().nullable(),
  city: z.string().nullable(),
  county: z.string().nullable(),
  state: z.string(),
  zip: z.string().nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
});

export const ComplianceSummarySchema = z.object({
  window_note: z.string(),
  type_a_citations: z.number().int().nonnegative(),
  type_b_citations: z.number().int().nonnegative(),
  substantiated_complaints: z.number().int().nonnegative(),
  inconclusive_complaints: z.number().int().nonnegative(),
  unsubstantiated_complaints: z.number().int().nonnegative(),
  total_visits: z.number().int().nonnegative(),
  last_visit_date: z.string().nullable(),
  plain_english_notes: z.array(z.string()),
});

export const ProvenanceSchema = z.object({
  source_url: z.string().url(),
  dataset_source: z.string(),
  last_verified_at: z.string(),
});

export const ClinicalClearancesSchema = z.object({
  dementia_care_cleared: z.boolean(),
  delayed_egress_approved: z.boolean(),
  hospice_waiver_approved: z.boolean(),
  hospice_waiver_capacity: z.number().int().nonnegative().nullable(),
  non_ambulatory_capacity: z.number().int().nonnegative().nullable(),
  bedridden_capacity: z.number().int().nonnegative().nullable(),
  client_served_codes: z.array(z.string()),
  cdss_clearance_comments: z.string().nullable(),
  district_office_name: z.string().nullable().optional(),
  district_office_phone: z.string().nullable().optional(),
  verified_at: z.string(),
});

export type ClinicalClearances = z.infer<typeof ClinicalClearancesSchema>;

/**
 * Canonical Phase 1 Facility JSON schema aligned with the
 * California Agent-Friendly RCFE Directory architecture plan.
 */
export const CanonicalFacilitySchema = z.object({
  cdss_facility_number: z.string().regex(/^\d{9}$/),
  name: z.string(),
  license_status: LicenseStatusSchema,
  license_effective_date: z.string().nullable(),
  closed_date: z.string().nullable(),
  facility_type: FacilityTypeSchema,
  capacity: z.number().int().nonnegative().nullable(),
  accepts_alw_medi_cal: z.boolean(),
  can_route_paid_leads: z.boolean(),
  licensee: z.string().nullable(),
  administrator: z.string().nullable(),
  phone: z.string().nullable(),
  regional_office: z.string().nullable(),
  location: FacilityLocationSchema,
  clinical_clearances: ClinicalClearancesSchema.optional(),
  compliance_summary_reported: ComplianceSummarySchema,
  compliance_summary_3yr_complaints: z.object({
    complaints_logged: z.number().int().nonnegative(),
    substantiated_allegations: z.number().int().nonnegative(),
    type_a_citations: z.number().int().nonnegative(),
    type_b_citations: z.number().int().nonnegative(),
  }),
  provenance: ProvenanceSchema,
});

export type CanonicalFacility = z.infer<typeof CanonicalFacilitySchema>;
