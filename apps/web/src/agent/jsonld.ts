import type { CityCatalogSummary, CountyCatalogSummary, DetailedFacilityProfile } from "@rcfe/db/queries";
import type { RegulatoryGuide } from "./guides.js";

export function buildWebsiteJsonLd(baseUrl: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "California RCFE Catalog",
    url: baseUrl,
    description:
      "Public California Residential Care Facility for the Elderly (RCFE) licensing, Title 22 compliance, and Medi-Cal ALW directory.",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${baseUrl}/?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildDatasetJsonLd(
  baseUrl: string,
  summary: CountyCatalogSummary,
): Record<string, unknown> {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "California Residential Care Facilities for the Elderly (RCFE) Licensing, Compliance & Medi-Cal ALW Dataset",
    alternateName: "California RCFE Catalog",
    description: `Daily-synced public dataset covering all ${summary.totals.totalFacilities.toLocaleString("en-US")} California Residential Care Facilities for the Elderly (${summary.totals.licensed.toLocaleString("en-US")} Licensed, ${summary.totals.alwLicensed.toLocaleString("en-US")} Medi-Cal ALW, ${summary.totals.geocoded.toLocaleString("en-US")} geocoded) compiled from California CDSS CCLD and DHCS public records.`,
    url: `${cleanBase}/`,
    license: "https://www.cdss.ca.gov/inforesources/community-care-licensing",
    isAccessibleForFree: true,
    isBasedOn: [
      "https://www.ccld.dss.ca.gov/carefacilitysearch/",
      "https://www.dhcs.ca.gov/services/ltc/Pages/AssistedLivingWaiver.aspx",
      "https://data.chhs.ca.gov/dataset/licensed-healthcare-facility-listing",
      "https://www.census.gov/programs-surveys/popest.html",
    ],
    creator: {
      "@type": "Organization",
      name: "California RCFE Catalog",
      url: `${cleanBase}/`,
    },
    spatialCoverage: {
      "@type": "Place",
      name: "California, United States",
    },
    dateModified: summary.lastSuccessfulSyncAt ?? undefined,
    variableMeasured: [
      "CDSS 9-digit Facility Number",
      "License Status (Licensed, Pending, Probation, Closed)",
      "Licensed Bed Capacity",
      "Title 22 Type A and Type B Citations",
      "Substantiated Complaint Allegations",
      "Medi-Cal Assisted Living Waiver (ALW) Eligibility",
      "PostGIS Geographic Coordinates",
    ],
    distribution: [
      {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: `${cleanBase}/api/v1/facilities`,
      },
      {
        "@type": "DataDownload",
        encodingFormat: "application/openapi+json",
        contentUrl: `${cleanBase}/openapi.json`,
      },
      {
        "@type": "DataDownload",
        encodingFormat: "text/plain",
        contentUrl: `${cleanBase}/llms.txt`,
      },
    ],
  };
}

export function buildFacilityJsonLd(
  profile: DetailedFacilityProfile,
  baseUrl: string,
): [Record<string, unknown>, Record<string, unknown>] {
  const f = profile.facility;
  const c = f.compliance_summary_reported;

  const business: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "MedicalBusiness"],
    "@id": `${baseUrl}/facility/${f.cdss_facility_number}`,
    url: `${baseUrl}/facility/${f.cdss_facility_number}`,
    name: f.name,
    description: `${f.name} is a California Residential Care Facility for the Elderly (CDSS #${f.cdss_facility_number}) in ${f.location.city ?? f.location.county ?? "California"}. License status: ${f.license_status}. Capacity: ${f.capacity ?? "unspecified"} beds.`,
    identifier: {
      "@type": "PropertyValue",
      propertyID: "CDSS_FACILITY_NUMBER",
      value: f.cdss_facility_number,
    },
    sameAs: [f.provenance.source_url],
    address: {
      "@type": "PostalAddress",
      streetAddress: f.location.address ?? undefined,
      addressLocality: f.location.city ?? undefined,
      addressRegion: f.location.state,
      postalCode: f.location.zip ?? undefined,
      addressCountry: "US",
    },
    additionalProperty: [
      { "@type": "PropertyValue", name: "license_status", value: f.license_status },
      { "@type": "PropertyValue", name: "facility_type", value: f.facility_type },
      { "@type": "PropertyValue", name: "licensed_capacity", value: f.capacity },
      { "@type": "PropertyValue", name: "accepts_alw_medi_cal", value: f.accepts_alw_medi_cal },
      { "@type": "PropertyValue", name: "type_a_citations", value: c.type_a_citations },
      { "@type": "PropertyValue", name: "type_b_citations", value: c.type_b_citations },
      { "@type": "PropertyValue", name: "last_verified_at", value: f.provenance.last_verified_at },
    ],
  };

  if (f.phone) {
    business["telephone"] = f.phone;
  }
  if (f.location.lat !== null && f.location.lng !== null) {
    business["geo"] = {
      "@type": "GeoCoordinates",
      latitude: f.location.lat,
      longitude: f.location.lng,
    };
  }

  const faq: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `Is ${f.name} actively licensed by California CDSS?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${f.name} (CDSS Facility #${f.cdss_facility_number}) has license status "${f.license_status}"${f.license_effective_date ? `, first licensed on ${f.license_effective_date}` : ""}, with a licensed capacity of ${f.capacity !== null ? `${f.capacity} beds` : "unspecified capacity"}. Official source: ${f.provenance.source_url}.`,
        },
      },
      {
        "@type": "Question",
        name: `What citations or complaints are reported for ${f.name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `In the CDSS CCLD transparency reporting window, ${f.name} has ${c.type_a_citations} Type A (immediate risk) citations, ${c.type_b_citations} Type B (indirect risk) citations, and ${c.substantiated_complaints} substantiated complaint allegations across ${c.total_visits} visits${c.last_visit_date ? ` (last visit: ${c.last_visit_date})` : ""}.`,
        },
      },
      {
        "@type": "Question",
        name: `Does ${f.name} accept California Medi-Cal Assisted Living Waiver (ALW)?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.accepts_alw_medi_cal
            ? `Yes, ${f.name} matches the California DHCS Assisted Living Waiver (ALW) participating facility roster.`
            : `No, ${f.name} is not currently matched on the California DHCS Assisted Living Waiver (ALW) participating facility roster.`,
        },
      },
    ],
  };

  return [business, faq];
}

export function buildCityJsonLd(
  summary: CityCatalogSummary,
  displayCity: string,
  baseUrl: string,
): [Record<string, unknown>, Record<string, unknown>] {
  const t = summary.totals;
  const pageUrl = `${baseUrl}/city/${summary.slug}`;

  const collection: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": pageUrl,
    url: pageUrl,
    name: `${displayCity}, CA Senior Care & Board-and-Care Homes (RCFEs)`,
    description: `Browse ${t.licensed} actively licensed Residential Care Facilities for the Elderly in ${displayCity}, California (${t.smallBoardAndCareLicensed} small 1–6 bed homes, ${t.assistedLivingLicensed} assisted living communities, ${t.alwLicensed} Medi-Cal ALW homes).`,
  };

  const faq: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `How many licensed senior care homes (RCFEs) are in ${displayCity}, CA?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${displayCity}, California currently has ${t.licensed} actively licensed Residential Care Facilities for the Elderly (${t.totalFacilities} total CDSS records including closed and pending), of which ${t.zeroTypeALicensed} have zero reported Type A citations.`,
        },
      },
      {
        "@type": "Question",
        name: `How many 6-bed board-and-care homes are in ${displayCity}, CA?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `There are ${t.smallBoardAndCareLicensed} actively licensed small residential board-and-care homes (1–6 beds) and ${t.assistedLivingLicensed} larger assisted living communities (7+ beds) in ${displayCity}, California.`,
        },
      },
      {
        "@type": "Question",
        name: `Are there Medi-Cal Assisted Living Waiver (ALW) facilities in ${displayCity}, CA?`,
        acceptedAnswer: {
          "@type": "Answer",
          text:
            t.alwLicensed > 0
              ? `Yes. ${t.alwLicensed} actively licensed RCFEs in ${displayCity}, CA currently match California's DHCS Assisted Living Waiver (ALW) participating facility roster.`
              : `No actively licensed RCFEs in ${displayCity}, CA currently match California's DHCS Assisted Living Waiver (ALW) roster. Check nearby cities or ${summary.primaryCounty ?? "neighboring"} County ALW listings.`,
        },
      },
    ],
  };

  return [collection, faq];
}

export function buildGuideJsonLd(
  guide: RegulatoryGuide,
  baseUrl: string,
): [Record<string, unknown>, Record<string, unknown>] {
  const pageUrl = `${baseUrl}/guides/${guide.slug}`;
  const article: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": pageUrl,
    url: pageUrl,
    headline: guide.title,
    description: guide.description,
    dateModified: guide.updatedDate,
    publisher: {
      "@type": "Organization",
      name: "California RCFE Catalog",
      url: baseUrl,
    },
  };

  const faq: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return [article, faq];
}
