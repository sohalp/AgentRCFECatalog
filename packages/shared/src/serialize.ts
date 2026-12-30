import {
  buildCdssProvenanceUrl,
  isPaidLeadRoutingEligible,
  type FacilityTypeCode,
  type NormalizedLicenseStatus,
} from "./normalize.js";
import type { CanonicalFacility } from "./schemas.js";
import { buildDeterministicCitationNote } from "./title22.js";

export interface FacilityRecordForSerialization {
  cdssFacilityNumber: string;
  name: string;
  licenseStatus: NormalizedLicenseStatus;
  licenseFirstDate: string | null;
  closedDate: string | null;
  facilityType: FacilityTypeCode;
  capacity: number | null;
  acceptsAlwMediCal: boolean;
  licensee: string | null;
  administrator: string | null;
  phone: string | null;
  regionalOffice: string | null;
  address: string | null;
  city: string | null;
  county: string | null;
  state: string;
  zip: string | null;
  lat: number | null;
  lng: number | null;
  lastVisitDate: string | null;
  totalVisits: number;
  inspectTypeA: number;
  inspectTypeB: number;
  otherTypeA: number;
  otherTypeB: number;
  complaintTypeA: number;
  complaintTypeB: number;
  substantiatedAllegations: number;
  inconclusiveAllegations: number;
  unsubstantiatedAllegations: number;
  lastVerifiedAt: Date | string;
  dementiaCareCleared?: boolean;
  delayedEgressApproved?: boolean;
  hospiceWaiverApproved?: boolean;
  hospiceWaiverCapacity?: number | null;
  nonAmbulatoryCapacity?: number | null;
  bedriddenCapacity?: number | null;
  cdssClientServedCodes?: string[];
  cdssClearanceComments?: string | null;
  districtOfficeName?: string | null;
  districtOfficePhone?: string | null;
  clinicalVerifiedAt?: Date | string | null;
}

export interface CitationForSerialization {
  rawCode: string;
  pocDate: string | null;
}

export interface ComplaintForSerialization {
  complaintDate: string | null;
  substantiatedCount: number;
  typeACount: number;
  typeBCount: number;
}

export function serializeCanonicalFacility(
  facility: FacilityRecordForSerialization,
  citations: ReadonlyArray<CitationForSerialization>,
  complaints: ReadonlyArray<ComplaintForSerialization>,
  referenceDate: Date = new Date(),
): CanonicalFacility {
  const threeYearsAgo = new Date(referenceDate);
  threeYearsAgo.setFullYear(threeYearsAgo.getFullYear() - 3);
  const cutoffIso = threeYearsAgo.toISOString().slice(0, 10);

  const recentComplaints = complaints.filter(
    (c) => c.complaintDate !== null && c.complaintDate >= cutoffIso,
  );

  // Deduplicate identical citation+POC pairs to keep agent context concise
  const seenNotes = new Set<string>();
  const plainEnglishNotes: string[] = [];
  for (const citation of citations) {
    const note = buildDeterministicCitationNote({
      rawCode: citation.rawCode,
      pocDate: citation.pocDate,
    });
    if (!seenNotes.has(note)) {
      seenNotes.add(note);
      plainEnglishNotes.push(note);
    }
  }

  const totalTypeA = facility.inspectTypeA + facility.otherTypeA + facility.complaintTypeA;
  const totalTypeB = facility.inspectTypeB + facility.otherTypeB + facility.complaintTypeB;
  const lastVerifiedIso =
    facility.lastVerifiedAt instanceof Date
      ? facility.lastVerifiedAt.toISOString()
      : facility.lastVerifiedAt;

  const clinicalVerifiedIso =
    facility.clinicalVerifiedAt instanceof Date
      ? facility.clinicalVerifiedAt.toISOString()
      : (facility.clinicalVerifiedAt ?? null);

  return {
    cdss_facility_number: facility.cdssFacilityNumber,
    name: facility.name,
    license_status: facility.licenseStatus,
    license_effective_date: facility.licenseFirstDate,
    closed_date: facility.closedDate,
    facility_type: facility.facilityType,
    capacity: facility.capacity,
    accepts_alw_medi_cal: facility.acceptsAlwMediCal,
    can_route_paid_leads: isPaidLeadRoutingEligible({
      licenseStatus: facility.licenseStatus,
      acceptsAlwMediCal: facility.acceptsAlwMediCal,
    }),
    licensee: facility.licensee,
    administrator: facility.administrator,
    phone: facility.phone,
    regional_office: facility.regionalOffice,
    location: {
      address: facility.address,
      city: facility.city,
      county: facility.county,
      state: facility.state,
      zip: facility.zip,
      lat: facility.lat,
      lng: facility.lng,
    },
    ...(clinicalVerifiedIso
      ? {
          clinical_clearances: {
            dementia_care_cleared: Boolean(facility.dementiaCareCleared),
            delayed_egress_approved: Boolean(facility.delayedEgressApproved),
            hospice_waiver_approved: Boolean(facility.hospiceWaiverApproved),
            hospice_waiver_capacity: facility.hospiceWaiverCapacity ?? null,
            non_ambulatory_capacity: facility.nonAmbulatoryCapacity ?? null,
            bedridden_capacity: facility.bedriddenCapacity ?? null,
            client_served_codes: Array.isArray(facility.cdssClientServedCodes)
              ? facility.cdssClientServedCodes
              : [],
            cdss_clearance_comments: facility.cdssClearanceComments ?? null,
            ...(facility.districtOfficeName !== undefined
              ? { district_office_name: facility.districtOfficeName ?? null }
              : {}),
            ...(facility.districtOfficePhone !== undefined
              ? { district_office_phone: facility.districtOfficePhone ?? null }
              : {}),
            verified_at: clinicalVerifiedIso,
          },
        }
      : {}),
    compliance_summary_reported: {
      window_note: "CDSS CCLD rolling multi-year transparency reporting window (typically ~4-5 years)",
      type_a_citations: totalTypeA,
      type_b_citations: totalTypeB,
      substantiated_complaints: facility.substantiatedAllegations,
      inconclusive_complaints: facility.inconclusiveAllegations,
      unsubstantiated_complaints: facility.unsubstantiatedAllegations,
      total_visits: facility.totalVisits,
      last_visit_date: facility.lastVisitDate,
      plain_english_notes: plainEnglishNotes,
    },
    compliance_summary_3yr_complaints: {
      complaints_logged: recentComplaints.length,
      substantiated_allegations: recentComplaints.reduce((acc, c) => acc + c.substantiatedCount, 0),
      type_a_citations: recentComplaints.reduce((acc, c) => acc + c.typeACount, 0),
      type_b_citations: recentComplaints.reduce((acc, c) => acc + c.typeBCount, 0),
    },
    provenance: {
      source_url: buildCdssProvenanceUrl(facility.cdssFacilityNumber),
      dataset_source: "CDSS CCLD Transparency API + DHCS ALW Roster",
      last_verified_at: lastVerifiedIso,
    },
  };
}
