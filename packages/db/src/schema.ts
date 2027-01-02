import {
  bigserial,
  bigint,
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Custom PostGIS geography(Point, 4326) column representation for Drizzle.
 */
const geographyPoint = customType<{ data: string | null; driverData: string | null }>({
  dataType() {
    return "geography(Point, 4326)";
  },
});

export const syncRuns = pgTable(
  "sync_runs",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    jobType: varchar("job_type", { length: 32 }).notNull(),
    status: varchar("status", { length: 24 }).notNull(),
    sourceUrl: text("source_url"),
    sourceFilename: text("source_filename"),
    sourceSha256: varchar("source_sha256", { length: 64 }),
    recordsRead: integer("records_read").notNull().default(0),
    recordsInserted: integer("records_inserted").notNull().default(0),
    recordsUpdated: integer("records_updated").notNull().default(0),
    recordsUnchanged: integer("records_unchanged").notNull().default(0),
    recordsFailed: integer("records_failed").notNull().default(0),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [index("idx_sync_runs_job_started").on(table.jobType, table.startedAt)],
);

export const facilities = pgTable(
  "facilities",
  {
    cdssFacilityNumber: varchar("cdss_facility_number", { length: 9 }).primaryKey(),
    rawFacilityType: varchar("raw_facility_type", { length: 128 }),
    facilityType: varchar("facility_type", { length: 64 }).notNull(),
    name: text("name").notNull(),
    licensee: text("licensee"),
    administrator: text("administrator"),
    phone: varchar("phone", { length: 32 }),
    phoneNormalized: varchar("phone_normalized", { length: 16 }),
    address: text("address"),
    addressNormalized: text("address_normalized"),
    city: varchar("city", { length: 128 }),
    county: varchar("county", { length: 64 }),
    state: varchar("state", { length: 8 }).notNull().default("CA"),
    zip: varchar("zip", { length: 16 }),
    regionalOffice: varchar("regional_office", { length: 32 }),
    capacity: integer("capacity"),
    rawLicenseStatus: varchar("raw_license_status", { length: 64 }),
    licenseStatus: varchar("license_status", { length: 32 }).notNull(),
    licenseFirstDate: date("license_first_date"),
    closedDate: date("closed_date"),
    lastVisitDate: date("last_visit_date"),
    acceptsAlwMediCal: boolean("accepts_alw_medi_cal").notNull().default(false),
    dementiaCareCleared: boolean("dementia_care_cleared").notNull().default(false),
    delayedEgressApproved: boolean("delayed_egress_approved").notNull().default(false),
    hospiceWaiverApproved: boolean("hospice_waiver_approved").notNull().default(false),
    hospiceWaiverCapacity: integer("hospice_waiver_capacity"),
    nonAmbulatoryCapacity: integer("non_ambulatory_capacity"),
    bedriddenCapacity: integer("bedridden_capacity"),
    cdssClientServedCodes: jsonb("cdss_client_served_codes").$type<string[]>().notNull().default([]),
    cdssClearanceComments: text("cdss_clearance_comments"),
    districtOfficeName: varchar("district_office_name", { length: 128 }),
    districtOfficePhone: varchar("district_office_phone", { length: 32 }),
    clinicalSourceHash: varchar("clinical_source_hash", { length: 64 }),
    clinicalVerifiedAt: timestamp("clinical_verified_at", { withTimezone: true }),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    geom: geographyPoint("geom"),
    geocodeSource: varchar("geocode_source", { length: 32 }).notNull().default("none"),
    geocodeStatus: varchar("geocode_status", { length: 32 }).notNull().default("pending"),
    geocodedAddressHash: varchar("geocoded_address_hash", { length: 64 }),
    inspectionVisits: integer("inspection_visits").notNull().default(0),
    complaintVisits: integer("complaint_visits").notNull().default(0),
    otherVisits: integer("other_visits").notNull().default(0),
    totalVisits: integer("total_visits").notNull().default(0),
    inspectTypeA: integer("inspect_type_a").notNull().default(0),
    inspectTypeB: integer("inspect_type_b").notNull().default(0),
    otherTypeA: integer("other_type_a").notNull().default(0),
    otherTypeB: integer("other_type_b").notNull().default(0),
    complaintTypeA: integer("complaint_type_a").notNull().default(0),
    complaintTypeB: integer("complaint_type_b").notNull().default(0),
    totalAllegations: integer("total_allegations").notNull().default(0),
    inconclusiveAllegations: integer("inconclusive_allegations").notNull().default(0),
    substantiatedAllegations: integer("substantiated_allegations").notNull().default(0),
    unsubstantiatedAllegations: integer("unsubstantiated_allegations").notNull().default(0),
    unfoundedAllegations: integer("unfounded_allegations").notNull().default(0),
    sourceUrl: text("source_url").notNull(),
    rowHash: varchar("row_hash", { length: 64 }).notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_facilities_county_status").on(table.county, table.licenseStatus),
    index("idx_facilities_status_alw").on(table.licenseStatus, table.acceptsAlwMediCal),
    index("idx_facilities_addr_zip").on(table.addressNormalized, table.zip),
    index("idx_facilities_phone_zip").on(table.phoneNormalized, table.zip),
    index("idx_facilities_geocode_status").on(table.geocodeStatus, table.county),
  ],
);

export const inspections = pgTable(
  "inspections",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    cdssFacilityNumber: varchar("cdss_facility_number", { length: 9 })
      .notNull()
      .references(() => facilities.cdssFacilityNumber, { onDelete: "cascade" }),
    visitDate: date("visit_date").notNull(),
    visitCategory: varchar("visit_category", { length: 32 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_inspections_facility_date").on(table.cdssFacilityNumber, table.visitDate)],
);

export const citations = pgTable(
  "citations",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    cdssFacilityNumber: varchar("cdss_facility_number", { length: 9 })
      .notNull()
      .references(() => facilities.cdssFacilityNumber, { onDelete: "cascade" }),
    ordinal: integer("ordinal").notNull(),
    rawCode: varchar("raw_code", { length: 64 }).notNull(),
    baseSection: varchar("base_section", { length: 32 }).notNull(),
    authority: varchar("authority", { length: 32 }).notNull(),
    pocDate: date("poc_date"),
    plainEnglishNote: text("plain_english_note").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_citations_facility").on(table.cdssFacilityNumber, table.ordinal),
    index("idx_citations_base_section").on(table.baseSection),
  ],
);

export const complaints = pgTable(
  "complaints",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    cdssFacilityNumber: varchar("cdss_facility_number", { length: 9 })
      .notNull()
      .references(() => facilities.cdssFacilityNumber, { onDelete: "cascade" }),
    ordinal: integer("ordinal").notNull(),
    complaintDate: date("complaint_date"),
    substantiatedCount: integer("substantiated_count").notNull().default(0),
    inconclusiveCount: integer("inconclusive_count").notNull().default(0),
    unsubstantiatedCount: integer("unsubstantiated_count").notNull().default(0),
    unfoundedCount: integer("unfounded_count").notNull().default(0),
    typeACount: integer("type_a_count").notNull().default(0),
    typeBCount: integer("type_b_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_complaints_facility_date").on(table.cdssFacilityNumber, table.complaintDate)],
);

export const dhcsAlwRosters = pgTable(
  "dhcs_alw_rosters",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    rosterKey: varchar("roster_key", { length: 64 }).notNull().unique(),
    npiNumber: varchar("npi_number", { length: 20 }).notNull(),
    legalName: text("legal_name"),
    businessName: text("business_name"),
    capacityPerPeu: integer("capacity_per_peu"),
    address: text("address"),
    address2: text("address_2"),
    addressNormalized: text("address_normalized"),
    city: varchar("city", { length: 128 }),
    county: varchar("county", { length: 64 }),
    zip: varchar("zip", { length: 16 }),
    phone: varchar("phone", { length: 32 }),
    phoneNormalized: varchar("phone_normalized", { length: 16 }),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    cdssFacilityNumber: varchar("cdss_facility_number", { length: 9 }).references(
      () => facilities.cdssFacilityNumber,
      { onDelete: "set null" },
    ),
    matchMethod: varchar("match_method", { length: 32 }).notNull().default("unmatched"),
    matchConfidence: numeric("match_confidence", { precision: 4, scale: 2 }).notNull().default("0.00"),
    rowHash: varchar("row_hash", { length: 64 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_dhcs_alw_facility").on(table.cdssFacilityNumber),
    index("idx_dhcs_alw_match").on(table.matchMethod, table.isActive),
  ],
);

export const facilityChangeEvents = pgTable(
  "facility_change_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    syncRunId: bigint("sync_run_id", { mode: "number" }).references(() => syncRuns.id, {
      onDelete: "set null",
    }),
    cdssFacilityNumber: varchar("cdss_facility_number", { length: 9 })
      .notNull()
      .references(() => facilities.cdssFacilityNumber, { onDelete: "cascade" }),
    eventType: varchar("event_type", { length: 40 }).notNull(),
    fieldName: varchar("field_name", { length: 64 }).notNull(),
    oldValue: text("old_value"),
    newValue: text("new_value"),
    detectedAt: timestamp("detected_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_change_events_facility_time").on(table.cdssFacilityNumber, table.detectedAt),
    index("idx_change_events_type_time").on(table.eventType, table.detectedAt),
  ],
);

export const facilityClaimRequests = pgTable(
  "facility_claim_requests",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    cdssFacilityNumber: varchar("cdss_facility_number", { length: 9 })
      .notNull()
      .references(() => facilities.cdssFacilityNumber, { onDelete: "cascade" }),
    contactName: varchar("contact_name", { length: 120 }).notNull(),
    role: varchar("role", { length: 40 }).notNull(),
    email: varchar("email", { length: 160 }).notNull(),
    phone: varchar("phone", { length: 32 }).notNull(),
    phoneMatchesCdss: boolean("phone_matches_cdss").notNull().default(false),
    openBeds: integer("open_beds"),
    monthlyRateRange: varchar("monthly_rate_range", { length: 80 }),
    notes: text("notes"),
    verificationStatus: varchar("verification_status", { length: 32 })
      .notNull()
      .default("pending_verification"),
    submitterIpHash: varchar("submitter_ip_hash", { length: 64 }),
    userAgent: varchar("user_agent", { length: 256 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_claim_requests_facility_created").on(table.cdssFacilityNumber, table.createdAt),
    index("idx_claim_requests_ip_created").on(table.submitterIpHash, table.createdAt),
  ],
);

export const healthcareFacilities = pgTable(
  "healthcare_facilities",
  {
    oshpdId: varchar("oshpd_id", { length: 16 }).primaryKey(),
    facilityName: text("facility_name").notNull(),
    facilityCategory: varchar("facility_category", { length: 96 }).notNull(),
    facilityLevel: varchar("facility_level", { length: 64 }),
    erServiceLevel: varchar("er_service_level", { length: 64 }),
    hasEmergencyDept: boolean("has_emergency_dept").notNull().default(false),
    totalBeds: integer("total_beds"),
    address: text("address"),
    city: varchar("city", { length: 128 }),
    county: varchar("county", { length: 64 }),
    zip: varchar("zip", { length: 16 }),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    geom: geographyPoint("geom").notNull(),
    sourceUrl: text("source_url").notNull(),
    rowHash: varchar("row_hash", { length: 64 }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_healthcare_facilities_county_er").on(table.county, table.hasEmergencyDept)],
);

export const countyDemographics = pgTable("county_demographics", {
  county: varchar("county", { length: 64 }).primaryKey(),
  countyFips: varchar("county_fips", { length: 5 }).notNull().unique(),
  popVintageYear: integer("pop_vintage_year").notNull(),
  incomeVintageYear: integer("income_vintage_year"),
  totalPopulation: integer("total_population").notNull(),
  pop65Plus: integer("pop_65_plus").notNull(),
  pop75Plus: integer("pop_75_plus").notNull(),
  pop85Plus: integer("pop_85_plus").notNull(),
  medianAge: numeric("median_age", { precision: 4, scale: 1 }),
  medianHouseholdIncome: integer("median_household_income"),
  sourceUrl: text("source_url").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const proAccessRequests = pgTable(
  "pro_access_requests",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    contactName: varchar("contact_name", { length: 120 }).notNull(),
    email: varchar("email", { length: 160 }).notNull(),
    organization: varchar("organization", { length: 160 }),
    role: varchar("role", { length: 40 }).notNull(),
    preferredChannel: varchar("preferred_channel", { length: 32 }).notNull(),
    wtpBand: varchar("wtp_band", { length: 32 }).notNull(),
    source: varchar("source", { length: 32 }).notNull().default("direct"),
    sourceTool: varchar("source_tool", { length: 64 }),
    useCaseNotes: text("use_case_notes"),
    status: varchar("status", { length: 32 }).notNull().default("new"),
    submitterIpHash: varchar("submitter_ip_hash", { length: 64 }),
    userAgent: varchar("user_agent", { length: 256 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_pro_access_created").on(table.createdAt),
    index("idx_pro_access_ip_created").on(table.submitterIpHash, table.createdAt),
  ],
);

export type FacilityRow = typeof facilities.$inferSelect;
export type NewFacilityRow = typeof facilities.$inferInsert;
export type SyncRunRow = typeof syncRuns.$inferSelect;
export type FacilityChangeEventRow = typeof facilityChangeEvents.$inferSelect;
export type FacilityClaimRequestRow = typeof facilityClaimRequests.$inferSelect;
export type NewFacilityClaimRequestRow = typeof facilityClaimRequests.$inferInsert;
export type ProAccessRequestRow = typeof proAccessRequests.$inferSelect;
export type NewProAccessRequestRow = typeof proAccessRequests.$inferInsert;
