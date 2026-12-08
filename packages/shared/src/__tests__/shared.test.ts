import { describe, expect, it } from "vitest";
import {
  buildDeterministicCitationNote,
  CanonicalFacilitySchema,
  classifyFacilityType,
  isPaidLeadRoutingEligible,
  lookupRegulation,
  normalizeAddress,
  normalizeLicenseStatus,
  normalizePhone,
  parseUsDate,
  serializeCanonicalFacility,
} from "../index.js";

describe("@rcfe/shared normalization & compliance guardrails", () => {
  it("normalizes addresses, phones, dates, and statuses deterministically", () => {
    expect(normalizeAddress("1234 Sunset Blvd., Suite 2")).toBe("1234 SUNSET BLVD STE 2");
    expect(normalizeAddress("7121 Main Avenue")).toBe("7121 MAIN AVE");
    expect(normalizePhone("(916) 555-1234")).toBe("9165551234");
    expect(normalizePhone("1-916-555-1234")).toBe("9165551234");
    expect(parseUsDate("5/6/2026")).toBe("2026-05-06");
    expect(parseUsDate("11/23/2026")).toBe("2026-11-23");
    expect(parseUsDate("")).toBeNull();
    expect(normalizeLicenseStatus("ON PROBATION")).toBe("Probation");
    expect(normalizeLicenseStatus("LICENSED")).toBe("Licensed");
  });

  it("classifies small 6-bed board-and-care vs assisted living vs CCRC", () => {
    expect(classifyFacilityType("RESIDENTIAL CARE ELDERLY", 6)).toBe("RCFE_SMALL_BOARD_AND_CARE");
    expect(classifyFacilityType("RESIDENTIAL CARE ELDERLY", 48)).toBe("RCFE_ASSISTED_LIVING");
    expect(classifyFacilityType("RCFE-CONTINUING CARE RETIREMENT COMMUNITY", 376)).toBe(
      "RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY",
    );
  });

  it("enforces CA H&S Code 1569.47 & Anti-Kickback lead routing guardrails", () => {
    expect(isPaidLeadRoutingEligible({ licenseStatus: "Licensed", acceptsAlwMediCal: false })).toBe(
      true,
    );
    expect(isPaidLeadRoutingEligible({ licenseStatus: "Licensed", acceptsAlwMediCal: true })).toBe(
      false,
    );
    expect(isPaidLeadRoutingEligible({ licenseStatus: "Probation", acceptsAlwMediCal: false })).toBe(
      false,
    );
    expect(isPaidLeadRoutingEligible({ licenseStatus: "Pending", acceptsAlwMediCal: false })).toBe(
      false,
    );
    expect(isPaidLeadRoutingEligible({ licenseStatus: "Closed", acceptsAlwMediCal: false })).toBe(
      false,
    );
  });

  it("generates deterministic Title 22 and H&S Code plain-English notes", () => {
    const def = lookupRegulation("87411(a)");
    expect(def.authority).toBe("Title 22 CCR");
    expect(def.title).toContain("Personnel");

    const note = buildDeterministicCitationNote({ rawCode: "87411(a)", pocDate: "2025-08-14" });
    expect(note).toContain("Title 22 CCR § 87411(a)");
    expect(note).toContain("Plan of Correction date: 2025-08-14");

    const hsDef = lookupRegulation("1569.695(a)");
    expect(hsDef.authority).toBe("CA Health & Safety Code");
    expect(hsDef.title).toContain("Emergency");
  });

  it("serializes a canonical facility record matching CanonicalFacilitySchema", () => {
    const result = serializeCanonicalFacility(
      {
        cdssFacilityNumber: "317001234",
        name: "Oak Ridge Senior Care Home",
        licenseStatus: "Licensed",
        licenseFirstDate: "2018-04-12",
        closedDate: null,
        facilityType: "RCFE_SMALL_BOARD_AND_CARE",
        capacity: 6,
        acceptsAlwMediCal: false,
        licensee: "Oak Ridge LLC",
        administrator: "Jane Doe",
        phone: "(916) 555-0199",
        regionalOffice: "14",
        address: "1234 Sunset Blvd",
        city: "Rocklin",
        county: "PLACER",
        state: "CA",
        zip: "95765",
        lat: 38.7907,
        lng: -121.2358,
        lastVisitDate: "2026-05-06",
        totalVisits: 5,
        inspectTypeA: 0,
        inspectTypeB: 1,
        otherTypeA: 0,
        otherTypeB: 0,
        complaintTypeA: 0,
        complaintTypeB: 0,
        substantiatedAllegations: 1,
        inconclusiveAllegations: 0,
        unsubstantiatedAllegations: 2,
        lastVerifiedAt: "2026-12-06T08:00:00.000Z",
      },
      [
        { rawCode: "87411(a)", pocDate: "2025-08-14" },
        { rawCode: "87411(a)", pocDate: "2025-08-14" }, // duplicate should be deduplicated
      ],
      [
        { complaintDate: "2025-09-01", substantiatedCount: 1, typeACount: 0, typeBCount: 1 },
        { complaintDate: "2021-01-15", substantiatedCount: 2, typeACount: 1, typeBCount: 0 }, // outside 3yr window
      ],
      new Date("2026-12-06T00:00:00.000Z"),
    );

    const validated = CanonicalFacilitySchema.parse(result);
    expect(validated.can_route_paid_leads).toBe(true);
    expect(validated.compliance_summary_reported.type_b_citations).toBe(1);
    expect(validated.compliance_summary_reported.plain_english_notes).toHaveLength(1);
    expect(validated.compliance_summary_3yr_complaints.complaints_logged).toBe(1);
    expect(validated.compliance_summary_3yr_complaints.substantiated_allegations).toBe(1);
    expect(validated.provenance.source_url).toBe(
      "https://www.ccld.dss.ca.gov/carefacilitysearch/FacDetail/317001234",
    );
  });
});
