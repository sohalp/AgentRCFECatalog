import type { CityDirectoryRow } from "@rcfe/db/queries";
import type { CountyDirectoryEntry } from "../repository.js";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function renderRobotsTxt(baseUrl: string): string {
  return `# California RCFE Catalog — Open Public Licensing & Compliance Directory
# Search engines and AI assistants are explicitly welcome.
# Bulk crawlers are directed to canonical HTML & Markdown pages rather than duplicate JSON API or query-string permutations.
User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /
Allow: /assets/
Disallow: /api/v1/
Disallow: /*?

# Live user-triggered AI assistants (full access including API & search)
User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: Claude-User
Allow: /

User-agent: Perplexity-User
Allow: /

# AI training/indexing crawlers & search engines (canonical pages + .md mirrors; skip /api/v1/ & query permutations)
User-agent: GPTBot
Allow: /
Allow: /assets/
Disallow: /api/v1/
Disallow: /*?

User-agent: ClaudeBot
Allow: /
Allow: /assets/
Disallow: /api/v1/
Disallow: /*?

User-agent: PerplexityBot
Allow: /
Allow: /assets/
Disallow: /api/v1/
Disallow: /*?

User-agent: Google-Extended
Allow: /
Allow: /assets/
Disallow: /api/v1/
Disallow: /*?

User-agent: Applebot-Extended
Allow: /
Allow: /assets/
Disallow: /api/v1/
Disallow: /*?

User-agent: DuckAssistBot
Allow: /
Allow: /assets/
Disallow: /api/v1/
Disallow: /*?

User-agent: Bingbot
Allow: /
Allow: /assets/
Disallow: /api/v1/
Disallow: /*?

User-agent: Amazonbot
Allow: /
Allow: /assets/
Disallow: /api/v1/
Disallow: /*?

User-agent: Meta-ExternalAgent
Allow: /
Allow: /assets/
Disallow: /api/v1/
Disallow: /*?

User-agent: Meta-WebIndexer
Allow: /
Allow: /assets/
Disallow: /api/v1/
Disallow: /*?

# Non-search SEO & bulk scrapers blocked to protect $0 public infrastructure
User-agent: MJ12bot
Disallow: /

User-agent: DataForSeoBot
Disallow: /

User-agent: AhrefsBot
Disallow: /

User-agent: SemrushBot
Disallow: /

User-agent: DotBot
Disallow: /

User-agent: BLEXBot
Disallow: /

User-agent: ElevenlabsCrawler
Disallow: /

User-agent: Bytespider
Disallow: /

User-agent: PetalBot
Disallow: /

User-agent: SERankingBacklinksBot
Disallow: /

User-agent: Reflectionbot
Disallow: /

Sitemap: ${baseUrl}/sitemap.xml
`;
}

export function renderSitemapIndex(baseUrl: string, facilityPageCount: number): string {
  const entries = [
    `${baseUrl}/sitemaps/core.xml`,
    `${baseUrl}/sitemaps/counties.xml`,
    `${baseUrl}/sitemaps/cities.xml`,
    ...Array.from(
      { length: Math.max(facilityPageCount, 1) },
      (_, i) => `${baseUrl}/sitemaps/facilities/${i + 1}.xml`,
    ),
  ];

  const body = entries
    .map((loc) => `  <sitemap><loc>${escapeXml(loc)}</loc></sitemap>`)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</sitemapindex>
`;
}

export function renderCoreSitemap(baseUrl: string): string {
  const urls = [
    { loc: `${baseUrl}/`, changefreq: "daily", priority: "1.0" },
    { loc: `${baseUrl}/map`, changefreq: "daily", priority: "0.95" },
    { loc: `${baseUrl}/insights`, changefreq: "daily", priority: "0.95" },
    { loc: `${baseUrl}/changes`, changefreq: "daily", priority: "0.9" },
    { loc: `${baseUrl}/compare`, changefreq: "weekly", priority: "0.85" },
    { loc: `${baseUrl}/cities`, changefreq: "daily", priority: "0.9" },
    { loc: `${baseUrl}/counties`, changefreq: "weekly", priority: "0.9" },
    { loc: `${baseUrl}/guides`, changefreq: "weekly", priority: "0.9" },
    { loc: `${baseUrl}/guides/type-a-vs-type-b-citations`, changefreq: "weekly", priority: "0.85" },
    { loc: `${baseUrl}/guides/medi-cal-assisted-living-waiver-alw`, changefreq: "weekly", priority: "0.85" },
    { loc: `${baseUrl}/guides/board-and-care-vs-assisted-living-california`, changefreq: "weekly", priority: "0.85" },
    { loc: `${baseUrl}/sources`, changefreq: "daily", priority: "0.8" },
    { loc: `${baseUrl}/support`, changefreq: "monthly", priority: "0.5" },
    { loc: `${baseUrl}/privacy`, changefreq: "monthly", priority: "0.4" },
    { loc: `${baseUrl}/terms`, changefreq: "monthly", priority: "0.4" },
  ];

  const body = urls
    .map(
      (u) =>
        `  <url><loc>${escapeXml(u.loc)}</loc><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

export function renderCountiesSitemap(baseUrl: string, counties: CountyDirectoryEntry[]): string {
  const body = counties
    .map(
      (c) =>
        `  <url><loc>${escapeXml(`${baseUrl}/county/${c.slug}`)}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

export function renderCitiesSitemap(baseUrl: string, cities: CityDirectoryRow[]): string {
  const body = cities
    .map(
      (c) =>
        `  <url><loc>${escapeXml(`${baseUrl}/city/${c.slug}`)}</loc><changefreq>daily</changefreq><priority>0.85</priority></url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

export function renderFacilitiesSitemap(
  baseUrl: string,
  rows: ReadonlyArray<{ cdssFacilityNumber: string; updatedAt: Date; licenseStatus?: string }>,
): string {
  const body = rows
    .map((r) => {
      const lastmod = r.updatedAt instanceof Date ? r.updatedAt.toISOString().slice(0, 10) : "";
      const lastmodTag = lastmod ? `<lastmod>${lastmod}</lastmod>` : "";
      const isActive =
        !r.licenseStatus ||
        r.licenseStatus === "Licensed" ||
        r.licenseStatus === "Probation" ||
        r.licenseStatus === "On Probation";
      const priority = isActive ? "0.7" : "0.3";
      const changefreq = isActive ? "weekly" : "monthly";
      return `  <url><loc>${escapeXml(`${baseUrl}/facility/${r.cdssFacilityNumber}`)}</loc>${lastmodTag}<changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}
