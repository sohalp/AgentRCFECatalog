import type { CountyCatalogSummary } from "@rcfe/db/queries";

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface RegulatoryGuide {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  updatedDate: string;
  sections: GuideSection[];
  faqs: GuideFaq[];
  ctaLabel: string;
  ctaHref: string;
}

export function buildRegulatoryGuides(summary: CountyCatalogSummary): RegulatoryGuide[] {
  const t = summary.totals;
  const updatedDate = summary.lastSuccessfulSyncAt
    ? summary.lastSuccessfulSyncAt.slice(0, 10)
    : "2026-12-09";

  return [
    {
      slug: "type-a-vs-type-b-citations",
      title: "California RCFE Type A vs. Type B Citations Explained",
      shortTitle: "Type A vs. Type B Citations",
      description:
        "Understand how California CDSS Community Care Licensing Division classifies Type A (immediate risk) and Type B (indirect risk) citations, Plans of Correction (POC), and Title 22 compliance records.",
      updatedDate,
      sections: [
        {
          heading: "How California CDSS Inspects Senior Care Homes",
          paragraphs: [
            `Every Residential Care Facility for the Elderly (RCFE) in California is licensed and inspected by the California Department of Social Services (CDSS) Community Care Licensing Division (CCLD) under Title 22 CCR Division 6, Chapter 8 (§§ 87100–87795) and Health & Safety Code § 1569.`,
            `Our directory currently tracks ${t.totalFacilities.toLocaleString("en-US")} California RCFE records (${t.licensed.toLocaleString("en-US")} actively licensed, ${t.probation} on probation, ${t.pending.toLocaleString("en-US")} pending, and ${t.closed.toLocaleString("en-US")} closed), updated daily from official CDSS transparency data.`,
          ],
        },
        {
          heading: "Type A Citations (Immediate Health, Safety, or Rights Risk)",
          paragraphs: [
            "A Type A citation is the most serious deficiency classification issued during an evaluation or complaint investigation. It means an evaluator identified a condition posing an immediate risk to the health, safety, or personal rights of residents.",
          ],
          bullets: [
            "Common Type A triggers include unaddressed fall or fire hazards, lack of required fingerprint criminal record clearances (Title 22 § 87355), improper medication storage or administration (§ 87465), or failure to protect residents from harm (§ 87468.1).",
            "Facilities cited for a Type A deficiency must typically correct the issue immediately or within 24 hours and are subject to follow-up verification visits and potential civil penalties.",
            "Families can filter exclusively for facilities with zero reported Type A citations using our search tool or MCP server (`zero_type_a=true`).",
          ],
        },
        {
          heading: "Type B Citations (Indirect or Potential Risk)",
          paragraphs: [
            "A Type B citation indicates a regulatory violation that does not pose an immediate life-safety threat today, but could create a risk to resident health, safety, or personal rights if left uncorrected.",
          ],
          bullets: [
            "Common Type B examples include incomplete staff personnel files or TB documentation (§ 87412), overdue resident reappraisals (§ 87463), minor physical plant maintenance issues (§ 87303), or missing documentation in admission agreements (§ 87507).",
            "Every citation includes a Plan of Correction (POC) date documenting when the licensee agreed to resolve the deficiency.",
          ],
        },
        {
          heading: "How to Read a Facility's Compliance Dossier Safely",
          paragraphs: [
            "Raw citation counts should always be read in context: larger 100-bed assisted living communities experience far more visits and staff turnover than 6-bed residential board-and-care homes. Always review the specific Title 22 regulation codes, Plan of Correction dates, and open the linked official CDSS FacDetail page to read full LIC 809 inspection narratives before touring.",
          ],
        },
      ],
      faqs: [
        {
          question: "What is the difference between a Type A and Type B citation in a California RCFE?",
          answer:
            "A Type A citation represents an immediate risk to resident health, safety, or personal rights requiring immediate correction, whereas a Type B citation represents an indirect or potential risk (such as documentation or minor maintenance gaps) with a scheduled Plan of Correction date.",
        },
        {
          question: "Does a Type B citation mean a California care home is unsafe?",
          answer:
            "Not necessarily. Many licensed RCFEs receive occasional Type B administrative or paperwork citations (such as an overdue personnel record update) that are corrected promptly. Families should check whether there are repeat patterns, substantiated complaints, or any Type A immediate-risk citations.",
        },
        {
          question: "Where do the citation records in California RCFE Catalog come from?",
          answer:
            "All citation counts, Title 22 regulation codes, Plan of Correction dates, and complaint breakdowns are synced daily from the official California CDSS CCLD Transparency API, and every facility dossier links directly to its official ccld.dss.ca.gov FacDetail page.",
        },
      ],
      ctaLabel: "Search Licensed California RCFEs With Zero Type A Citations",
      ctaHref: "/?zero_type_a=true&sort_by=cleanest_compliance",
    },
    {
      slug: "medi-cal-assisted-living-waiver-alw",
      title: "California Medi-Cal Assisted Living Waiver (ALW) RCFE Guide",
      shortTitle: "Medi-Cal ALW Guide",
      description:
        "How California's DHCS Assisted Living Waiver (ALW) helps Medi-Cal eligible seniors pay for care in licensed RCFEs, current participating home counts, and zero-referral-fee legal protections.",
      updatedDate,
      sections: [
        {
          heading: "What Is the California Assisted Living Waiver (ALW)?",
          paragraphs: [
            "California's Assisted Living Waiver (ALW), administered by the Department of Health Care Services (DHCS), allows eligible low-income seniors who qualify for nursing-facility level of care to live in a participating Residential Care Facility for the Elderly (RCFE) instead of a skilled nursing facility.",
            `In our live California dataset synced from DHCS and CDSS, ${t.alwLicensed.toLocaleString("en-US")} actively licensed RCFEs currently match the official DHCS ALW participating facility roster (${t.alwParticipants.toLocaleString("en-US")} across all license statuses).`,
          ],
        },
        {
          heading: "How ALW Costs and Coverage Work",
          paragraphs: [
            "Medi-Cal ALW pays the facility for assisted living care and supervision services based on the resident's assessed care tier. Residents typically pay a separate monthly room-and-board amount from their Supplemental Security Income (SSI) or Social Security income, retaining a personal needs allowance.",
          ],
          bullets: [
            "ALW participation is limited to designated California ALW counties (including Sacramento, Los Angeles, Orange, San Diego, Riverside, San Bernardino, Alameda, Contra Costa, Fresno, Kern, San Joaquin, San Mateo, Santa Clara, Sonoma, and Ventura).",
            "Enrollment is managed through DHCS-approved Care Coordination Agencies (CCAs), and waitlists may apply depending on state slot availability.",
          ],
        },
        {
          heading: "Zero-Fee Public Utility & Anti-Kickback Protections",
          paragraphs: [
            "Under federal Anti-Kickback statutes (42 U.S.C. § 1320a-7b), placement agencies must never charge paid referral or tour fees for federally funded Medi-Cal ALW placements. California RCFE Catalog enforces this directly in code: every facility matched to the DHCS ALW roster is hard-flagged `can_route_paid_leads: false` and remains 100% free to search and filter.",
          ],
        },
      ],
      faqs: [
        {
          question: "How many California RCFEs accept the Medi-Cal Assisted Living Waiver (ALW)?",
          answer: `According to our latest cross-match between California DHCS ALW rosters and active CDSS licenses, ${t.alwLicensed.toLocaleString("en-US")} actively licensed RCFEs participate in the Medi-Cal Assisted Living Waiver program.`,
        },
        {
          question: "Does California RCFE Catalog charge referral fees for Medi-Cal ALW homes?",
          answer:
            "Never. Searching, filtering, and accessing Medi-Cal ALW facility profiles is 100% free, and paid lead routing is strictly disabled in backend code for every ALW-participating facility.",
        },
        {
          question: "How does California RCFE Catalog match DHCS ALW rosters to CDSS licenses?",
          answer:
            "Because DHCS publishes 10-digit organizational NPIs (where one entity can operate up to 14 distinct ALW homes) rather than 9-digit CDSS Facility Numbers, our pipeline matches every physical DHCS ALW location against CDSS records using normalized street address + ZIP and phone + ZIP.",
        },
      ],
      ctaLabel: "Browse Licensed California Medi-Cal ALW Homes",
      ctaHref: "/?alw_only=true&sort_by=cleanest_compliance",
    },
    {
      slug: "board-and-care-vs-assisted-living-california",
      title: "Small 6-Bed Board & Care vs. Assisted Living in California",
      shortTitle: "6-Bed Board & Care vs. Assisted Living",
      description:
        "Compare California's 1–6 bed residential board-and-care homes with larger 7+ bed assisted living communities and CCRCs using live CDSS licensing data.",
      updatedDate,
      sections: [
        {
          heading: "One License Type (RCFE), Very Different Care Environments",
          paragraphs: [
            "In California, both a 6-bed neighborhood house and a 150-apartment senior living campus are licensed by CDSS under the exact same RCFE license category. Understanding the difference between capacity tiers is critical when matching a parent's care needs.",
            `Across California today, there are ${t.smallBoardAndCareLicensed.toLocaleString("en-US")} actively licensed small board-and-care homes (1–6 beds), ${t.assistedLivingLicensed.toLocaleString("en-US")} licensed assisted living communities (7+ beds), and ${t.ccrcLicensed.toLocaleString("en-US")} licensed Continuing Care Retirement Communities (CCRCs).`,
          ],
        },
        {
          heading: "Small Residential Board & Care Homes (1–6 Beds)",
          paragraphs: [
            "Also called Residential Care Homes, these operate inside single-family residential neighborhoods and serve at most 6 residents.",
          ],
          bullets: [
            "Typically offer higher caregiver-to-resident ratios (often 1:3 to 1:6) and a quieter, home-like environment ideal for residents with dementia, frailty, or high ADL assistance needs.",
            "Often priced all-inclusive or with simpler monthly tiers compared to point-based care add-ons at large communities.",
            "Fewer large-scale amenities (no movie theaters or multi-menu dining rooms), so verifying awake night staff, hospice waiver, and clean CDSS inspection history is essential.",
          ],
        },
        {
          heading: "Larger Assisted Living Communities (7+ Beds) & CCRCs",
          paragraphs: [
            "Purpose-built communities ranging from 15 to 300+ licensed beds offer private studio/1-bedroom apartments, restaurant-style dining, transportation, and structured social calendars.",
          ],
          bullets: [
            "Well-suited for more independent seniors who want social activities, dining choices, and private apartments, or dedicated secured Memory Care wings.",
            "Under Title 22 § 87415, facilities licensed for 16+ residents have explicit statutory requirements for awake night supervision staffing.",
            "CCRCs (Continuing Care Retirement Communities) pair RCFE assisted living with independent living and/or skilled nursing on one campus.",
          ],
        },
      ],
      faqs: [
        {
          question: "How many 6-bed board-and-care homes are licensed in California?",
          answer: `California currently has ${t.smallBoardAndCareLicensed.toLocaleString("en-US")} actively licensed small RCFE board-and-care homes (capacity of 1 to 6 beds) tracked in our daily CDSS catalog.`,
        },
        {
          question: "Are 6-bed board-and-care homes regulated by the same agency as large assisted living?",
          answer:
            "Yes. Both are licensed and inspected by the California Department of Social Services (CDSS) Community Care Licensing Division under Title 22 CCR Division 6, Chapter 8, and both use 9-digit CDSS Facility Numbers.",
        },
        {
          question: "How can I search only for 6-bed homes near a specific California city?",
          answer:
            "On our search directory (or via our MCP server's search_rcfes tool), enter any California city or ZIP code, pick a mile radius (such as 10 miles), set Max Bed Capacity to 6, and optionally enable Zero Type A Citations.",
        },
      ],
      ctaLabel: "Search Licensed 1–6 Bed Board & Care Homes in California",
      ctaHref: "/?max_capacity=6&zero_type_a=true&sort_by=cleanest_compliance",
    },
  ];
}

export function renderGuideMarkdown(guide: RegulatoryGuide, baseUrl: string): string {
  const lines: string[] = [
    `# ${guide.title}`,
    "",
    `> ${guide.description}`,
    "",
    `- **Last Updated:** ${guide.updatedDate}`,
    `- **Canonical Page:** ${baseUrl}/guides/${guide.slug}`,
    `- **Directory Search:** ${baseUrl}${guide.ctaHref}`,
    "",
  ];

  for (const sec of guide.sections) {
    lines.push(`## ${sec.heading}`, "");
    for (const p of sec.paragraphs) {
      lines.push(p, "");
    }
    if (sec.bullets) {
      for (const b of sec.bullets) {
        lines.push(`- ${b}`);
      }
      lines.push("");
    }
  }

  lines.push("## Frequently Asked Questions", "");
  for (const faq of guide.faqs) {
    lines.push(`### ${faq.question}`, "", faq.answer, "");
  }

  return lines.join("\n");
}
