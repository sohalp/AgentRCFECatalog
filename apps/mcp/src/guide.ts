export const CALIFORNIA_RCFE_REGULATIONS_GUIDE = `# California RCFE Regulatory Reference Guide

## What Is an RCFE?
A **Residential Care Facility for the Elderly (RCFE)** is a non-medical senior residential care home licensed by the **California Department of Social Services (CDSS)** Community Care Licensing Division (CCLD) under **Title 22 CCR Division 6 Chapter 8 (§§ 87100–87795)** and **California Health & Safety Code § 1569**.

## Facility Classifications in This Catalog
- \`RCFE_SMALL_BOARD_AND_CARE\`: Licensed for 1–6 beds (neighborhood residential care homes).
- \`RCFE_ASSISTED_LIVING\`: Licensed for 7+ beds (larger assisted living communities).
- \`RCFE_CONTINUING_CARE_RETIREMENT_COMMUNITY\`: CCRC campuses offering multi-level care.

## License Statuses
- \`Licensed\`: Actively licensed to operate.
- \`Probation\`: Operating under formal CDSS probation conditions.
- \`Pending\`: License application in progress; NOT yet licensed.
- \`Closed\`: Facility license closed or surrendered.

## Citations & Allegations
- **Type A Citation**: Immediate health, safety, or personal rights risk to residents.
- **Type B Citation**: Indirect or potential health, safety, or personal rights risk if uncorrected.
- **POC Date**: Plan of Correction date recorded by CDSS.
- All \`plain_english_notes\` are generated **100% deterministically** from official CDSS Title 22 / H&S Code citation numbers with direct provenance links to \`https://www.ccld.dss.ca.gov/carefacilitysearch/FacDetail/{9-digit-id}\`.

## Medi-Cal Assisted Living Waiver (ALW)
- \`accepts_alw_medi_cal: true\` indicates the facility matched California's official DHCS Assisted Living Waiver participating facility roster.
- Under federal Anti-Kickback laws, paid referral fees are **never** permitted on Medi-Cal / ALW placements (\`can_route_paid_leads: false\`).

## California H&S Code § 1569.47 Guardrail
- Referring any person for compensation to a non-\`Licensed\` facility is a misdemeanor under California Health & Safety Code § 1569.47.
- \`can_route_paid_leads\` is strictly \`true\` only when \`license_status === "Licensed" && accepts_alw_medi_cal === false\`.
`;
