import { describe, expect, it } from "vitest";
import { EXPECTED_CDSS_HEADERS, parseCdssCsv, SchemaDriftError } from "../cdss/parser.js";
import { parseDhcsAlwCsv } from "../dhcs/parser.js";
import { buildCensusBatchCsv, parseCensusBatchResponse } from "../geocode/census.js";

const CDSS_HEADER = [
  ...EXPECTED_CDSS_HEADERS,
  "Complaint Info- Date, #Sub A, # Inc A, # Uns A, # Unf A, # TypeA, # TypeB ...",
]
  .map((h) => `"${h}"`)
  .join(",");

describe("CDSS variable-width CSV parser", () => {
  it("parses rows with 38 columns ('No Complaints') and rows with multiple 7-column complaint tuples", () => {
    const csv = [
      CDSS_HEADER,
      // 38 columns + 2 complaint tuples (7 + 7 = 14 trailing cols -> 51 total cols)
      `"RESIDENTIAL CARE ELDERLY","317001234","OAK RIDGE CARE","OAK RIDGE LLC","JANE DOE","(916) 555-0100","1234 SUNSET BLVD","ROCKLIN","CA","95765","PLACER","14","6","LICENSED","4/12/2018","","5/6/2026","2","2","1","5","87411(a), 87303(a)","08/14/2025, 05/15/2026","05/06/2026, 08/10/2025, 03/01/2024","05/06/2026, 03/01/2024","0","1","08/10/2025","1","0","0","1","4","0","1","2","1","09/16/2026","1","0","1","0","0","1","07/14/2025","0","0","1","1","0","0"`,
      // 38 columns with blank Facility Type and blank County Name + "No Complaints"
      `"","486804477","Aria Care Home","T-JA Enterprise LLC","","(707) 310-8020","330 MOKELUMNE DR","VALLEJO","CA","94589","","21","6","PENDING","10/28/2026","","","0","0","0","0","","","","","0","0","","0","0","0","0","0","0","0","0","0","No Complaints"`,
    ].join("\n");

    const res = parseCdssCsv(csv);
    expect(res.facilities).toHaveLength(2);
    expect(res.skippedRows).toBe(0);

    const oak = res.facilities[0]!;
    expect(oak.cdssFacilityNumber).toBe("317001234");
    expect(oak.facilityType).toBe("RCFE_SMALL_BOARD_AND_CARE");
    expect(oak.licenseStatus).toBe("Licensed");
    expect(oak.citations).toHaveLength(2);
    expect(oak.citations[0]!.baseSection).toBe("87411");
    expect(oak.citations[0]!.pocDate).toBe("2025-08-14");
    expect(oak.complaints).toHaveLength(2);
    expect(oak.complaints[0]).toMatchObject({
      complaintDate: "2026-09-16",
      substantiatedCount: 1,
      unsubstantiatedCount: 1,
      typeBCount: 1,
    });
    expect(oak.inspections.length).toBe(3);

    const aria = res.facilities[1]!;
    expect(aria.rawFacilityType).toBe("RESIDENTIAL CARE ELDERLY");
    expect(aria.county).toBeNull();
    expect(aria.licenseStatus).toBe("Pending");
    expect(aria.complaints).toHaveLength(0);
  });

  it("handles CDSS unescaped interior quotes in names (e.g. nickname quotes)", () => {
    const csv = [
      CDSS_HEADER,
      `"RESIDENTIAL CARE ELDERLY","306004524","ALPINE B II CARE","ALPINE B II, INC.","KAHDIJA"HEIDI"BAHA","(949) 454-8349","26352 PAPAGAYO DRIVE","MISSION VIEJO","CA","92691","ORANGE","22","6","LICENSED","5/31/2013","","6/1/2026","4","0","0","4","87303(e)(2)","06/15/2026","06/01/2026","06/01/2026","0","0","","0","0","0","0","0","0","0","0","0","No Complaints"`,
    ].join("\n");

    const res = parseCdssCsv(csv);
    expect(res.facilities).toHaveLength(1);
    expect(res.facilities[0]!.administrator).toBe('KAHDIJA"HEIDI"BAHA');
    expect(res.facilities[0]!.county).toBe("ORANGE");
  });

  it("fails fast with SchemaDriftError when CDSS header columns shift or rename", () => {
    const badHeader = CDSS_HEADER.replace("Facility Status", "License State");
    const csv = `${badHeader}\n"RESIDENTIAL CARE ELDERLY","317001234"`;
    expect(() => parseCdssCsv(csv)).toThrow(SchemaDriftError);
  });
});

describe("DHCS ALW CSV parser", () => {
  it("parses NPI, coordinates, trimmed names, and normalized address/phone", () => {
    const csv = [
      "X,Y,OBJECTID,Number,Legal_Name,Business_Name,Capacity_Per_PEU,Address,Address_2,City,County,Zip_Code,Phone_Number,Latitude,Longitude,CountyName",
      `-121.201763945,38.695052657,4,1952099863,"7121 MAIN, LLC   ","7121 MAIN, LLC   ",6,7121 MAIN AVENUE,,ORANGEVALE,SACRAMENTO,95662,707-430-1608,38.695052656669,-121.20176394526,Sacramento County`,
    ].join("\n");

    const rows = parseDhcsAlwCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      npiNumber: "1952099863",
      legalName: "7121 MAIN, LLC",
      addressNormalized: "7121 MAIN AVE",
      county: "SACRAMENTO",
      zip: "95662",
      phoneNormalized: "7074301608",
    });
    expect(rows[0]!.lat).toBeCloseTo(38.69505, 4);
    expect(rows[0]!.lng).toBeCloseTo(-121.20176, 4);
  });

  it("preserves multiple distinct ALW homes sharing a single organizational NPI", () => {
    const csv = [
      "X,Y,OBJECTID,Number,Legal_Name,Business_Name,Capacity_Per_PEU,Address,Address_2,City,County,Zip_Code,Phone_Number,Latitude,Longitude,CountyName",
      `-121.20,38.69,1,1376847814,"CARE GROUP LLC","HOME ONE",6,100 FIRST ST,,SACRAMENTO,SACRAMENTO,95814,916-555-0001,38.69,-121.20,Sacramento County`,
      `-121.25,38.72,2,1376847814,"CARE GROUP LLC","HOME TWO",6,200 SECOND ST,,SACRAMENTO,SACRAMENTO,95814,916-555-0002,38.72,-121.25,Sacramento County`,
    ].join("\n");

    const rows = parseDhcsAlwCsv(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0]!.rosterKey).not.toBe(rows[1]!.rosterKey);
  });
});

describe("US Census Batch Geocoder helpers", () => {
  it("builds batch CSV and parses matched coordinates + CA county FIPS", () => {
    const batch = buildCensusBatchCsv([
      {
        id: "317001234",
        address: "1234 Sunset Blvd",
        city: "Rocklin",
        state: "CA",
        zip: "95765",
      },
    ]);
    expect(batch).toBe("317001234,1234 Sunset Blvd,Rocklin,CA,95765");

    const response = [
      `"317001234","1234 Sunset Blvd, Rocklin, CA, 95765","Match","Exact","1234 SUNSET BLVD, ROCKLIN, CA, 95765","-121.2358,38.7907","123456","R","06","061","021203","1004"`,
      `"486804477","999 Unknown Rd, Nowhere, CA, 99999","No_Match"`,
    ].join("\n");

    const parsed = parseCensusBatchResponse(response);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toEqual({
      id: "317001234",
      matched: true,
      lat: 38.7907,
      lng: -121.2358,
      countyName: "PLACER",
    });
    expect(parsed[1]).toEqual({
      id: "486804477",
      matched: false,
      lat: null,
      lng: null,
      countyName: null,
    });
  });
});
