import { describe, expect, it } from "vitest";
import { SchemaDriftError } from "../cdss/parser.js";
import {
  mergeCountyDemographics,
  parseCensusPopEstCsv,
  parseCensusSaipeIncomeTxt,
} from "../census/parser.js";
import { parseHcaiHospitalsCsv } from "../hcai/parser.js";
import { assertTrustedHttpsUrl } from "../http-safe.js";

describe("SSRF guard (assertTrustedHttpsUrl)", () => {
  const allowed = new Set(["data.chhs.ca.gov", "www2.census.gov"]);

  it("allows trusted HTTPS URLs and blocks HTTP, private IPs, untrusted hosts, and credentials", () => {
    expect(assertTrustedHttpsUrl("https://data.chhs.ca.gov/api/3/action/package_show", allowed).hostname).toBe(
      "data.chhs.ca.gov",
    );
    expect(() => assertTrustedHttpsUrl("http://data.chhs.ca.gov/file.csv", allowed)).toThrow(/non-HTTPS/i);
    expect(() => assertTrustedHttpsUrl("https://169.254.169.254/latest/meta-data/", allowed)).toThrow(
      /untrusted upstream host/i,
    );
    expect(() => assertTrustedHttpsUrl("https://evil.example.com/payload.csv", allowed)).toThrow(
      /untrusted upstream host/i,
    );
    expect(() => assertTrustedHttpsUrl("https://user:pass@data.chhs.ca.gov/file.csv", allowed)).toThrow(
      /credentials/i,
    );
  });
});

describe("CA HCAI General Acute Care Hospitals parser", () => {
  const header =
    "OSHPD_ID,PERM_ID,FACILITY_NAME,LICENSE_NUM,FACILITY_LEVEL_DESC,DBA_ADDRESS1,DBA_CITY,DBA_ZIP_CODE,COUNTY_CODE,COUNTY_NAME,ER_SERVICE_LEVEL_DESC,TOTAL_NUMBER_BEDS,FACILITY_STATUS_DESC,FACILITY_STATUS_DATE,LICENSE_TYPE_DESC,LICENSE_CATEGORY_DESC,LATITUDE,LONGITUDE";

  it("extracts active Open General Acute Care Hospitals with valid CA coordinates and ER status", () => {
    const csv = [
      header,
      "106311000,111,SUTTER ROSEVILLE MEDICAL CENTER,123,Parent Facility,1 MEDICAL PLAZA DR,ROSEVILLE,95661,31,Placer,Emergency - Basic,382,Open,2020-01-01,Hospital,General Acute Care Hospital,38.7654,-121.2512",
      "106311001,112,PSYCHIATRIC HOSPITAL NO ER,124,Distinct Part Facility,100 MAIN ST,AUBURN,95603,31,Placer,None,60,Open,2020-01-01,Hospital,General Acute Care Hospital,38.8966,-121.0769",
      "106311002,113,CLOSED HOSPITAL,125,Parent Facility,200 MAIN ST,AUBURN,95603,31,Placer,Emergency - Basic,100,Closed,2019-01-01,Hospital,General Acute Care Hospital,38.8966,-121.0769",
      "106311003,114,SKILLED NURSING FACILITY,126,Parent Facility,300 MAIN ST,AUBURN,95603,31,Placer,None,90,Open,2020-01-01,LTC,Skilled Nursing Facility,38.8966,-121.0769",
      "106311004,115,BAD COORD HOSPITAL,127,Parent Facility,400 MAIN ST,AUBURN,95603,31,Placer,Emergency - Basic,50,Open,2020-01-01,Hospital,General Acute Care Hospital,10.0000,-121.0769",
    ].join("\n");

    const res = parseHcaiHospitalsCsv(csv);
    expect(res.totalRowsRead).toBe(5);
    expect(res.skippedInvalidCoords).toBe(1);
    expect(res.hospitals).toHaveLength(2);

    const sutter = res.hospitals.find((h) => h.oshpdId === "106311000");
    expect(sutter).toBeDefined();
    expect(sutter?.hasEmergencyDept).toBe(true);
    expect(sutter?.erServiceLevel).toBe("Emergency - Basic");
    expect(sutter?.county).toBe("PLACER");
    expect(sutter?.totalBeds).toBe(382);

    const noEr = res.hospitals.find((h) => h.oshpdId === "106311001");
    expect(noEr?.hasEmergencyDept).toBe(false);
    expect(noEr?.erServiceLevel).toBeNull();
  });

  it("throws SchemaDriftError when required HCAI columns are missing", () => {
    expect(() => parseHcaiHospitalsCsv("OSHPD_ID,FACILITY_NAME\n1,Test")).toThrow(SchemaDriftError);
  });
});

describe("US Census CA County Demographics parsers", () => {
  it("parses 58 CA counties from PopEst CSV picking latest YEAR and merges SAIPE incomes", () => {
    const popHeader =
      "SUMLEV,STATE,COUNTY,STNAME,CTYNAME,YEAR,POPESTIMATE,AGE65PLUS_TOT,AGE7579_TOT,AGE8084_TOT,AGE85PLUS_TOT,MEDIAN_AGE_TOT";
    const popLines = [popHeader];
    const saipeLines: string[] = [];

    for (let i = 1; i <= 58; i++) {
      const code = String(i * 2 - 1).padStart(3, "0");
      const name = `County${i} County`;
      // Earlier year (should be ignored in favor of YEAR=7)
      popLines.push(`050,06,${code},California,${name},6,10000,1500,300,200,100,39.0`);
      // Latest year
      popLines.push(`050,06,${code},California,${name},7,12000,2000,400,250,150,40.5`);

      // Build SAIPE fixed-width row (income at cols 134-139)
      const income = 70000 + i * 500;
      const prefix = `06 ${String(i * 2 - 1).padStart(3, " ")} `.padEnd(133, " ");
      const saipeRow = `${prefix}${String(income).padStart(6, " ")} 65000  75000 ${name} CA est24all.txt`;
      saipeLines.push(saipeRow);
    }

    const pops = parseCensusPopEstCsv(popLines.join("\n"));
    expect(pops).toHaveLength(58);
    expect(pops[0]!.totalPopulation).toBe(12000);
    expect(pops[0]!.pop75Plus).toBe(800); // 400 + 250 + 150
    expect(pops[0]!.pop85Plus).toBe(150);

    const incomes = parseCensusSaipeIncomeTxt(saipeLines.join("\n"));
    expect(incomes.size).toBe(58);
    expect(incomes.get("06001")).toBe(70500);

    const merged = mergeCountyDemographics({
      populations: pops,
      incomeByFips: incomes,
      popVintageYear: 2025,
      incomeVintageYear: 2024,
    });
    expect(merged).toHaveLength(58);
    expect(merged.every((m) => m.medianHouseholdIncome !== null)).toBe(true);
  });
});
