/**
 * Deterministic California Title 22 (Division 6, Chapter 8 — RCFE) &
 * Health & Safety Code (§ 1569.xxx) regulation reference lookup.
 *
 * Covers the highest-frequency citation sections observed across all
 * 13,362+ California RCFE records with zero LLM generation.
 */

export interface RegulationDefinition {
  code: string;
  authority: "Title 22 CCR" | "CA Health & Safety Code";
  title: string;
  summary: string;
}

const REGULATIONS: Readonly<Record<string, Omit<RegulationDefinition, "code">>> = {
  // Title 22 CCR — RCFE (Chapter 8, §§ 87100–87795)
  "80087": {
    authority: "Title 22 CCR",
    title: "Buildings and Grounds",
    summary: "General community care buildings, premises safety, and maintenance standards.",
  },
  "87202": {
    authority: "Title 22 CCR",
    title: "Fire Clearance",
    summary: "Required fire safety clearance and compliance with State Fire Marshal capacity/ambulatory limits.",
  },
  "87203": {
    authority: "Title 22 CCR",
    title: "Fire Safety",
    summary: "Ongoing fire safety standards, smoke/fire alarms, exits, and fire-safe premises upkeep.",
  },
  "87204": {
    authority: "Title 22 CCR",
    title: "Limitations — Capacity & Ambulatory Status",
    summary: "Operating within licensed bed capacity and approved ambulatory/non-ambulatory client limits.",
  },
  "87205": {
    authority: "Title 22 CCR",
    title: "Accountability of Licensee",
    summary: "Licensee responsibility for regulatory compliance and overall facility operation.",
  },
  "87207": {
    authority: "Title 22 CCR",
    title: "False Claims / Misrepresentation",
    summary: "Prohibition on false or misleading statements in facility licensing or operations.",
  },
  "87208": {
    authority: "Title 22 CCR",
    title: "Plan of Operation",
    summary: "Maintaining and operating in accordance with an approved written Plan of Operation.",
  },
  "87211": {
    authority: "Title 22 CCR",
    title: "Reporting Requirements",
    summary: "Mandatory timely reporting of unusual incidents, injuries, deaths, epidemics, or operational changes to CDSS.",
  },
  "87212": {
    authority: "Title 22 CCR",
    title: "Emergency Disaster Plan",
    summary: "Written disaster and mass-casualty plan, evacuation drills, and emergency preparedness.",
  },
  "87213": {
    authority: "Title 22 CCR",
    title: "Finances",
    summary: "Facility financial stability, budgeting, and proper handling of operating funds.",
  },
  "87217": {
    authority: "Title 22 CCR",
    title: "Safeguards for Resident Cash Resources & Valuables",
    summary: "Accounting, receipts, and safeguarding of resident cash resources, personal property, and valuables.",
  },
  "87219": {
    authority: "Title 22 CCR",
    title: "Planned Activities",
    summary: "Scheduled social, recreational, and physical activities appropriate to resident needs.",
  },
  "87224": {
    authority: "Title 22 CCR",
    title: "Eviction Procedures",
    summary: "Lawful notice, documentation, and permissible grounds for resident eviction.",
  },
  "87303": {
    authority: "Title 22 CCR",
    title: "Maintenance and Operation",
    summary: "Clean, safe, sanitary, and well-maintained physical plant, water temperature, lighting, and hazard control.",
  },
  "87305": {
    authority: "Title 22 CCR",
    title: "Alterations to Existing Buildings or New Facilities",
    summary: "CDSS notification and approval before structural modifications or room use changes.",
  },
  "87307": {
    authority: "Title 22 CCR",
    title: "Personal Accommodations and Services",
    summary: "Resident bedroom furnishings, linens, toilet/bath facilities, and living space standards.",
  },
  "87309": {
    authority: "Title 22 CCR",
    title: "Storage Space",
    summary: "Locked/safe storage of medications, disinfectants, poisons, cleaning solutions, and resident belongings.",
  },
  "87355": {
    authority: "Title 22 CCR",
    title: "Criminal Record Clearance",
    summary: "Fingerprint background checks and criminal record clearance or exemption before staff/volunteers begin work.",
  },
  "87405": {
    authority: "Title 22 CCR",
    title: "Administrator — Qualifications and Duties",
    summary: "Certified RCFE administrator qualifications, active certification, and facility oversight duties.",
  },
  "87411": {
    authority: "Title 22 CCR",
    title: "Personnel Requirements — General",
    summary: "Sufficient qualified staff, health screenings, TB clearance, CPR/first aid, and personnel qualifications.",
  },
  "87412": {
    authority: "Title 22 CCR",
    title: "Personnel Records",
    summary: "Complete, up-to-date staff files including applications, training logs, health/TB clearances, and work schedules.",
  },
  "87415": {
    authority: "Title 22 CCR",
    title: "Night Supervision",
    summary: "Required awake or on-call night staffing and supervision based on facility capacity.",
  },
  "87456": {
    authority: "Title 22 CCR",
    title: "Evaluation of Suitability for Admission",
    summary: "Pre-admission interview and assessment confirming the facility can meet a prospective resident's care needs.",
  },
  "87457": {
    authority: "Title 22 CCR",
    title: "Pre-Admission Appraisal",
    summary: "Documented pre-admission appraisal of resident physical, mental, and functional care requirements.",
  },
  "87458": {
    authority: "Title 22 CCR",
    title: "Medical Assessment",
    summary: "Required physician medical assessment (LIC 602) prior to admission and upon significant health changes.",
  },
  "87463": {
    authority: "Title 22 CCR",
    title: "Reappraisals",
    summary: "Updating resident care appraisals whenever significant physical, mental, or social changes occur.",
  },
  "87464": {
    authority: "Title 22 CCR",
    title: "Basic Services",
    summary: "Provision of required basic care, supervision, meals, housekeeping, laundry, and assistance with daily living.",
  },
  "87465": {
    authority: "Title 22 CCR",
    title: "Incidental Medical and Dental Care Services",
    summary: "Medication storage, assistance with self-administration, MAR documentation, first aid supplies, and medical follow-up.",
  },
  "87466": {
    authority: "Title 22 CCR",
    title: "Observation of the Resident",
    summary: "Regular staff observation of residents for changes in physical, mental, emotional, or social functioning.",
  },
  "87467": {
    authority: "Title 22 CCR",
    title: "Resident Participation in Decision Making",
    summary: "Involving residents and representatives in care planning and daily living decisions.",
  },
  "87468": {
    authority: "Title 22 CCR",
    title: "Personal Rights (General)",
    summary: "Protection of resident dignity, privacy, freedom from abuse/neglect, and personal rights.",
  },
  "87468.1": {
    authority: "Title 22 CCR",
    title: "Personal Rights of Residents in All Facilities",
    summary: "Core resident rights including dignity, safe and comfortable accommodations, privacy, and freedom from harm.",
  },
  "87468.2": {
    authority: "Title 22 CCR",
    title: "Additional Personal Rights of Residents in Privately Operated Facilities",
    summary: "Resident rights to informed consent, grievance procedures, visitors, and respectful care.",
  },
  "87470": {
    authority: "Title 22 CCR",
    title: "Advance Health Care Directives & DNR/POLST Requests",
    summary: "Proper handling, documentation, and honoring of resident advance directives and DNR/POLST orders.",
  },
  "87506": {
    authority: "Title 22 CCR",
    title: "Resident Records",
    summary: "Complete, confidential, and up-to-date resident files (admission agreements, appraisals, medical and contact records).",
  },
  "87507": {
    authority: "Title 22 CCR",
    title: "Admission Agreements",
    summary: "Signed written admission agreements specifying basic services, monthly rates, refunds, and rate-increase notices.",
  },
  "87555": {
    authority: "Title 22 CCR",
    title: "General Food Service Requirements",
    summary: "Nutritious meals, food safety and sanitation, proper storage temperatures, menus, and emergency food/water supply.",
  },
  "87606": {
    authority: "Title 22 CCR",
    title: "Care of Bedridden Residents",
    summary: "Fire clearance and specialized care requirements for bedridden residents.",
  },
  "87608": {
    authority: "Title 22 CCR",
    title: "Postural Supports",
    summary: "Physician orders, safety rules, and restrictions governing postural supports and protective devices.",
  },
  "87611": {
    authority: "Title 22 CCR",
    title: "Allowable Health Conditions",
    summary: "Rules for caring for residents with allowable restricted health conditions.",
  },
  "87612": {
    authority: "Title 22 CCR",
    title: "Restricted Health Conditions",
    summary: "Care plans, skilled-professional oversight, and documentation for restricted health conditions.",
  },
  "87615": {
    authority: "Title 22 CCR",
    title: "Prohibited Health Conditions",
    summary: "Restrictions against admitting or retaining residents with prohibited health conditions without a CDSS exception.",
  },
  "87618": {
    authority: "Title 22 CCR",
    title: "Oxygen Administration — Gas and Liquid",
    summary: "Safe storage, no-smoking signage, and physician oversight for resident oxygen use.",
  },
  "87625": {
    authority: "Title 22 CCR",
    title: "Managing Incontinence",
    summary: "Care protocols, supplies, and privacy standards for managing resident bowel or bladder incontinence.",
  },
  "87628": {
    authority: "Title 22 CCR",
    title: "Diabetes Care",
    summary: "Blood glucose monitoring, insulin handling rules, and licensed-professional oversight for diabetic residents.",
  },
  "87632": {
    authority: "Title 22 CCR",
    title: "Hospice Care Waiver",
    summary: "Hospice waiver eligibility, hospice care plans, and coordination with licensed hospice agencies.",
  },
  "87633": {
    authority: "Title 22 CCR",
    title: "Hospice Care for Terminally Ill Residents",
    summary: "Written hospice care plan, staff training, and CDSS reporting requirements for hospice residents.",
  },
  "87705": {
    authority: "Title 22 CCR",
    title: "Care of Persons with Dementia",
    summary: "Dementia care plan of operation, specialized staff training, egress/delayed-egress safety, and supervision.",
  },
  "87755": {
    authority: "Title 22 CCR",
    title: "Inspection Authority & Deficiencies",
    summary: "CDSS inspection access, deficiency notices, and timely submission/completion of Plans of Correction.",
  },

  // California Health & Safety Code — RCFE Act (§ 1569.xxx)
  "1569.269": {
    authority: "CA Health & Safety Code",
    title: "Residents' Bill of Rights",
    summary: "Statutory rights of RCFE residents to dignity, safety, privacy, and freedom from abuse or neglect.",
  },
  "1569.311": {
    authority: "CA Health & Safety Code",
    title: "Care and Supervision Standards",
    summary: "Statutory requirements for resident care, supervision, and safety.",
  },
  "1569.312": {
    authority: "CA Health & Safety Code",
    title: "Basic Services",
    summary: "Statutory requirement to provide safe living accommodations, meals, care, supervision, and observation.",
  },
  "1569.605": {
    authority: "CA Health & Safety Code",
    title: "Surety Bond Requirement",
    summary: "Required fidelity/surety bond when safeguarding resident funds.",
  },
  "1569.618": {
    authority: "CA Health & Safety Code",
    title: "Administrator Presence & Qualifications",
    summary: "Statutory requirement for certified administrator presence and facility oversight.",
  },
  "1569.625": {
    authority: "CA Health & Safety Code",
    title: "Staff Training Requirements",
    summary: "Mandatory initial and annual caregiver training hours, including dementia and medication training.",
  },
  "1569.652": {
    authority: "CA Health & Safety Code",
    title: "Pre-Admission Fee & Rate Disclosures",
    summary: "Written disclosure of pre-admission fees, rates, and refund policies.",
  },
  "1569.69": {
    authority: "CA Health & Safety Code",
    title: "Medication Assistance Training",
    summary: "Mandatory initial and annual training for staff assisting residents with medications.",
  },
  "1569.695": {
    authority: "CA Health & Safety Code",
    title: "Emergency and Disaster Plan",
    summary: "Mandatory written emergency/disaster plan, staff training, and periodic evacuation drills.",
  },
  "1569.696": {
    authority: "CA Health & Safety Code",
    title: "Emergency Plan Accessibility & Review",
    summary: "Availability of the emergency and disaster plan to residents, families, and local authorities.",
  },
};

export function extractBaseSectionCode(rawCitationCode: string): string {
  const match = rawCitationCode.trim().match(/^(\d+(?:\.\d+)?)/);
  return match?.[1] ?? rawCitationCode.trim();
}

export function lookupRegulation(rawCitationCode: string): RegulationDefinition {
  const baseCode = extractBaseSectionCode(rawCitationCode);
  const found = REGULATIONS[baseCode];
  if (found) {
    return { code: baseCode, ...found };
  }
  const authority: RegulationDefinition["authority"] = baseCode.startsWith("1569")
    ? "CA Health & Safety Code"
    : "Title 22 CCR";
  return {
    code: baseCode,
    authority,
    title: `Section ${baseCode}`,
    summary: `California ${authority} § ${rawCitationCode.trim()} regulatory requirement.`,
  };
}

export interface CitationNoteInput {
  rawCode: string;
  pocDate?: string | null;
}

/**
 * Generates deterministic, hallucination-free plain-English citation notes
 * from official CDSS Title 22 / H&S Code citation numbers and POC dates.
 */
export function buildDeterministicCitationNote(input: CitationNoteInput): string {
  const trimmedCode = input.rawCode.trim();
  const def = lookupRegulation(trimmedCode);
  const pocSuffix = input.pocDate ? ` (Plan of Correction date: ${input.pocDate})` : "";
  return `${def.authority} § ${trimmedCode} — ${def.title}: ${def.summary}${pocSuffix}`;
}
