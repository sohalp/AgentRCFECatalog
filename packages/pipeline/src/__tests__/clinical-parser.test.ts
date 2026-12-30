import { describe, expect, it } from "vitest";
import { mergeCdssComments, parseCdssFacilityDetailClinical } from "../cdss/clinical.js";

describe("CDSS clinical clearances deterministic parser", () => {
  it("reconstructs mid-word 200-char wrapped COMMENTS + COMMENTS2 without duplicating repeated suffixes", () => {
    expect(
      mergeCdssComments(
        "WAIVER GRANTED FOR HOSPICE CARE FOR FO",
        "UR (4) RESIDENTS.",
      ),
    ).toBe("WAIVER GRANTED FOR HOSPICE CARE FOR FOUR (4) RESIDENTS.");

    expect(
      mergeCdssComments(
        "AGE RANGE 60 AND OVER. 6 RESIDENTS, OF WHICH 6 MAY BE NON-AMBULATORY. HOSPICE WAIVER FOR 6.",
        "6 RESIDENTS,OF WHICH 6 MAY BE NON-AMBULATORY. HOSPICE WAIVER FOR 6.",
      ),
    ).toBe("AGE RANGE 60 AND OVER. 6 RESIDENTS, OF WHICH 6 MAY BE NON-AMBULATORY. HOSPICE WAIVER FOR 6.");
  });

  it("parses code 983 Dementia, Delayed Egress, Hospice Waiver, Non-Ambulatory, and Bedridden counts", () => {
    const parsed = parseCdssFacilityDetailClinical({
      FacilityDetail: {
        CAPACITY: "132",
        CLIENTSERVED1: "983 - RCFE / DEMENTIA",
        COMMENTS:
          "AGE RANGE 60 AND OVER. 132 NON-AMBULATORY, OF WHICH 20 MAY BE         BEDRIDDEN. BEDRIDDEN APPROVED IN UNITS 111, 113-131. APPROVED FOR     DELAYED EGRESS. HOSPICE WAIVER FOR 25.",
        COMMENTS2: "",
        DISTRICTOFFICE: "SACRAMENTO NORTH ASC",
        DOTELEPHONE: "(916) 263-4700",
      },
    });

    expect(parsed.dementiaCareCleared).toBe(true);
    expect(parsed.delayedEgressApproved).toBe(true);
    expect(parsed.hospiceWaiverApproved).toBe(true);
    expect(parsed.hospiceWaiverCapacity).toBe(25);
    expect(parsed.nonAmbulatoryCapacity).toBe(132);
    expect(parsed.bedriddenCapacity).toBe(20);
    expect(parsed.clientServedCodes).toEqual(["983 - RCFE / DEMENTIA"]);
    expect(parsed.districtOfficeName).toBe("SACRAMENTO NORTH ASC");
  });

  it("parses spelled-out word numbers and wrapped comments accurately", () => {
    const parsed = parseCdssFacilityDetailClinical({
      FacilityDetail: {
        CAPACITY: "6",
        CLIENTSERVED1: "935 - ELDERLY",
        COMMENTS:
          "AGE 60 AND OVER. APPROVED FOR SIX (6) NON-AMBULATORY RESIDENTS, (1) OF WHOM MAY BE BEDRIDDEN. WAIVER GRANTED FOR HOSPICE CARE FOR FO",
        COMMENTS2: "UR (4) RESIDENTS.",
      },
    });

    expect(parsed.dementiaCareCleared).toBe(false);
    expect(parsed.delayedEgressApproved).toBe(false);
    expect(parsed.hospiceWaiverApproved).toBe(true);
    expect(parsed.hospiceWaiverCapacity).toBe(4);
    expect(parsed.nonAmbulatoryCapacity).toBe(6);
    expect(parsed.bedriddenCapacity).toBe(1);
  });

  it("respects negative clauses like AMBULATORY ONLY and NO HOSPICE WAIVER", () => {
    const parsed = parseCdssFacilityDetailClinical({
      FacilityDetail: {
        CAPACITY: "6",
        CLIENTSERVED1: "935 - ELDERLY",
        COMMENTS: "AMBULATORY ONLY. NO BEDRIDDEN. NO HOSPICE WAIVER. NOT APPROVED FOR DEMENTIA.",
        COMMENTS2: "",
      },
    });

    expect(parsed.dementiaCareCleared).toBe(false);
    expect(parsed.delayedEgressApproved).toBe(false);
    expect(parsed.hospiceWaiverApproved).toBe(false);
    expect(parsed.hospiceWaiverCapacity).toBeNull();
    expect(parsed.nonAmbulatoryCapacity).toBe(0);
    expect(parsed.bedriddenCapacity).toBe(0);
  });
});
