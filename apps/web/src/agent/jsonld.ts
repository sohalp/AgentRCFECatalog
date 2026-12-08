import type { DetailedFacilityProfile } from "@rcfe/db";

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
