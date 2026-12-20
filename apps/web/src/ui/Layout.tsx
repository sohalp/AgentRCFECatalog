import { raw } from "hono/html";
import type { PropsWithChildren } from "hono/jsx";
import { buildWebMcpBootstrapScript, type WebMcpToolContract } from "../agent/webmcp.js";
import { buildCompareTrayScript } from "./InteractiveTools.js";

export interface LayoutProps {
  title: string;
  description: string;
  canonicalUrl: string;
  markdownAlternateUrl?: string;
  robotsMeta?: string;
  jsonLdBlocks?: ReadonlyArray<Record<string, unknown>>;
  webMcpContracts?: WebMcpToolContract[];
}

export function Layout(props: PropsWithChildren<LayoutProps>) {
  const jsonLdScripts = (props.jsonLdBlocks ?? []).map((block) =>
    raw(`<script type="application/ld+json">${JSON.stringify(block).replace(/</g, "\\u003c")}</script>`),
  );

  const webMcpScripts =
    props.webMcpContracts && props.webMcpContracts.length > 0
      ? [
          raw(
            `<script type="application/webmcp+json">${JSON.stringify(props.webMcpContracts).replace(/</g, "\\u003c")}</script>`,
          ),
          raw(`<script>${buildWebMcpBootstrapScript(props.webMcpContracts)}</script>`),
        ]
      : [];

  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{props.title}</title>
        <meta name="description" content={props.description} />
        {props.robotsMeta ? <meta name="robots" content={props.robotsMeta} /> : null}
        <link rel="canonical" href={props.canonicalUrl} />
        {props.markdownAlternateUrl ? (
          <link rel="alternate" type="text/markdown" href={props.markdownAlternateUrl} />
        ) : null}
        <link rel="stylesheet" href="/assets/styles.css?v=4" />
        {jsonLdScripts}
        {webMcpScripts}
      </head>
      <body>
        <a class="skip-link" href="#main-content">
          Skip to main content
        </a>
        <header class="site-header">
          <div class="container header-inner">
            <a class="brand" href="/">
              <span class="brand-title">California RCFE Catalog</span>
              <span class="brand-sub">Verified CDSS Licensing, Title 22 Compliance &amp; Medi-Cal ALW Records</span>
            </a>
            <nav class="site-nav" aria-label="Primary navigation">
              <a href="/">Search</a>
              <a href="/compare">Compare</a>
              <a href="/insights">Data Atlas</a>
              <a href="/cities">Cities</a>
              <a href="/counties">Counties</a>
              <a href="/guides">Guides</a>
            </nav>
          </div>
        </header>

        <main id="main-content" class="site-main">
          <div class="container">{props.children}</div>
        </main>

        <footer class="site-footer">
          <div class="container footer-inner">
            <div>
              <strong>Data Provenance:</strong> Sourced directly from California Department of Social Services
              (CDSS CCLD) and Department of Health Care Services (DHCS ALW). Every facility links directly to its
              official state inspection record.
            </div>
            <div>
              <a href="/compare">Compare</a> &middot; <a href="/insights">Data Atlas</a> &middot;{" "}
              <a href="/cities">Cities</a> &middot; <a href="/guides">Guides</a> &middot;{" "}
              <a href="/llms.txt">llms.txt</a> &middot;{" "}
              <a href="/.well-known/mcp/server-card.json">MCP Card</a> &middot;{" "}
              <a href="https://glama.ai/mcp/connectors/com.californiaresidentialcarefacility/california-rcfe-catalog">
                Glama Connector
              </a>{" "}
              &middot; <a href="/openapi.json">OpenAPI 3.1</a>
            </div>
          </div>
        </footer>
        <aside
          id="rcfe-compare-tray"
          class="compare-tray"
          role="region"
          aria-label="Facility comparison tray"
          hidden
        ></aside>
        {raw(`<script>${buildCompareTrayScript()}</script>`)}
      </body>
    </html>
  );
}
