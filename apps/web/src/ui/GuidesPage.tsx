import type { RegulatoryGuide } from "../agent/guides.js";

export function GuidesIndexPage(props: { guides: RegulatoryGuide[] }) {
  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <span>California RCFE Guides</span>
      </nav>
      <h1>California Senior Care &amp; CDSS Licensing Guides</h1>
      <p class="lead">
        Plain-English regulatory guides backed by live California CDSS and DHCS database counts — built for
        families evaluating senior care homes and AI assistants citing verified licensing rules.
      </p>

      <div class="facility-list">
        {props.guides.map((g) => (
          <article class="facility-card">
            <h2 class="facility-name" style="margin-bottom:0.35rem;">
              <a href={`/guides/${g.slug}`}>{g.title}</a>
            </h2>
            <p class="facility-address" style="margin-bottom:0.75rem;">
              {g.description}
            </p>
            <div class="card-footer-links" style="margin-top:0;">
              <a href={`/guides/${g.slug}`}>Read full guide</a>
              <a href={`/guides/${g.slug}.md`}>Markdown (.md)</a>
              <span class="mono">Updated {g.updatedDate}</span>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

export function GuideDetailPage(props: { guide: RegulatoryGuide; otherGuides: RegulatoryGuide[] }) {
  const { guide, otherGuides } = props;
  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <a href="/guides">Guides</a> / <span>{guide.shortTitle}</span>
      </nav>

      <article class="panel">
        <div class="facility-card-top">
          <div>
            <h1>{guide.title}</h1>
            <p class="lead" style="margin-bottom:0.5rem;">
              {guide.description}
            </p>
            <span class="badge badge-neutral mono">Data updated {guide.updatedDate}</span>
          </div>
          <div class="actions-row">
            <a class="btn-secondary" href={`/guides/${guide.slug}.md`}>
              Markdown (.md)
            </a>
          </div>
        </div>

        <hr style="border:none;border-top:1px solid var(--border-hairline);margin:1.25rem 0;" />

        {guide.sections.map((sec) => (
          <section style="margin-bottom:1.5rem;">
            <h2>{sec.heading}</h2>
            {sec.paragraphs.map((p) => (
              <p>{p}</p>
            ))}
            {sec.bullets ? (
              <ul class="citation-list">
                {sec.bullets.map((b) => (
                  <li>{b}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}

        <div style="margin:1.5rem 0;">
          <a class="btn-primary" href={guide.ctaHref}>
            {guide.ctaLabel}
          </a>
        </div>
      </article>

      <section class="panel" aria-labelledby="guide-faq-heading">
        <h2 id="guide-faq-heading">Frequently Asked Questions</h2>
        {guide.faqs.map((faq) => (
          <div style="margin-bottom:1rem;">
            <h3>{faq.question}</h3>
            <p style="margin-top:0.25rem;">{faq.answer}</p>
          </div>
        ))}
      </section>

      {otherGuides.length > 0 ? (
        <section class="panel">
          <h2>More California RCFE Regulatory Guides</h2>
          <ul class="citation-list" style="margin-bottom:0;">
            {otherGuides.map((g) => (
              <li>
                <a href={`/guides/${g.slug}`}>{g.title}</a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
