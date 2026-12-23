import { raw } from "hono/html";
import type { PropsWithChildren } from "hono/jsx";
import { buildWebMcpBootstrapScript, type WebMcpToolContract } from "../agent/webmcp.js";
import { CaIcon } from "./CaIcons.js";
import { buildCompareTrayScript } from "./InteractiveTools.js";

export interface LayoutProps {
  title: string;
  description: string;
  canonicalUrl: string;
  markdownAlternateUrl?: string;
  robotsMeta?: string;
  jsonLdBlocks?: ReadonlyArray<Record<string, unknown>>;
  webMcpContracts?: WebMcpToolContract[];
  fullBleedMain?: boolean;
  lastSyncedDate?: string;
}

type NavKey = "search" | "compare" | "insights" | "cities" | "counties" | "guides";

function resolveActiveNav(canonicalUrl: string): NavKey | null {
  try {
    const pathname = new URL(canonicalUrl).pathname;
    if (pathname === "/" || pathname === "") return "search";
    if (pathname.startsWith("/compare")) return "compare";
    if (pathname.startsWith("/insights")) return "insights";
    if (pathname.startsWith("/cities") || pathname.startsWith("/city/")) return "cities";
    if (pathname.startsWith("/counties") || pathname.startsWith("/county/")) return "counties";
    if (pathname.startsWith("/guides")) return "guides";
    return null;
  } catch {
    return null;
  }
}

export function Layout(props: PropsWithChildren<LayoutProps>) {
  const activeNav = resolveActiveNav(props.canonicalUrl);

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
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="California RCFE Catalog" />
        <meta property="og:title" content={props.title} />
        <meta property="og:description" content={props.description} />
        <meta property="og:url" content={props.canonicalUrl} />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={props.title} />
        <meta name="twitter:description" content={props.description} />
        {props.robotsMeta ? <meta name="robots" content={props.robotsMeta} /> : null}
        <link rel="canonical" href={props.canonicalUrl} />
        {props.markdownAlternateUrl ? (
          <link rel="alternate" type="text/markdown" href={props.markdownAlternateUrl} />
        ) : null}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Public+Sans:wght@400;500;600;700;800&display=swap"
        />
        <link rel="stylesheet" href="/assets/styles.css?v=5" />
        {jsonLdScripts}
        {webMcpScripts}
      </head>
      <body>
        <a class="skip-link" href="#main-content">
          Skip to main content
        </a>

        <div class="utility-header" role="region" aria-label="Public data provenance">
          <div class="container utility-inner">
            <div class="utility-brand">
              <CaIcon name="cal-bear" size="md" class="utility-bear" />
              <span>
                <strong>California Public Care Data</strong> &middot; Synced daily from CDSS &amp; DHCS (ca.gov)
                <span class="utility-disclaimer"> &mdash; independent directory, not an official state site</span>
              </span>
            </div>
            <div class="utility-meta">
              {props.lastSyncedDate ? (
                <span class="utility-sync mono">CDSS sync {props.lastSyncedDate}</span>
              ) : null}
              <span>Zero Registration &middot; Free Access</span>
            </div>
          </div>
        </div>

        <header class="site-header">
          <div class="container header-inner">
            <a class="brand" href="/">
              <span class="brand-emblem" aria-hidden="true">
                <CaIcon name="ca-state" size="lg" class="brand-state-svg" />
              </span>
              <span class="brand-text">
                <span class="brand-title">California RCFE Catalog</span>
                <span class="brand-sub">Verified CDSS Licensing, Title 22 Compliance &amp; Medi-Cal ALW Records</span>
              </span>
            </a>
            <nav class="site-nav" aria-label="Primary navigation">
              <a href="/" class={activeNav === "search" ? "is-active" : undefined} aria-current={activeNav === "search" ? "page" : undefined}>
                <CaIcon name="search" size="xs" />
                <span>Search</span>
              </a>
              <a href="/compare" class={activeNav === "compare" ? "is-active" : undefined} aria-current={activeNav === "compare" ? "page" : undefined}>
                <CaIcon name="table" size="xs" />
                <span>Compare</span>
              </a>
              <a href="/insights" class={activeNav === "insights" ? "is-active" : undefined} aria-current={activeNav === "insights" ? "page" : undefined}>
                <CaIcon name="map" size="xs" />
                <span>Data Atlas</span>
              </a>
              <a href="/cities" class={activeNav === "cities" ? "is-active" : undefined} aria-current={activeNav === "cities" ? "page" : undefined}>
                <span>Cities</span>
              </a>
              <a href="/counties" class={activeNav === "counties" ? "is-active" : undefined} aria-current={activeNav === "counties" ? "page" : undefined}>
                <span>Counties</span>
              </a>
              <a href="/guides" class={activeNav === "guides" ? "is-active" : undefined} aria-current={activeNav === "guides" ? "page" : undefined}>
                <span>Guides</span>
              </a>
            </nav>
          </div>
        </header>

        <main id="main-content" class={props.fullBleedMain ? "site-main site-main-flush" : "site-main"}>
          {props.fullBleedMain ? props.children : <div class="container">{props.children}</div>}
        </main>

        <footer class="site-footer">
          <div class="container footer-inner">
            <div class="footer-provenance">
              <div class="footer-provenance-head">
                <CaIcon name="institute" size="sm" class="footer-ico" />
                <strong>Official California State Data Provenance</strong>
              </div>
              <p>
                Synced daily from California Department of Social Services (CDSS CCLD) and Department of Health Care
                Services (DHCS Medi-Cal ALW). Every facility links directly to its official state inspection record.
                California RCFE Catalog is an independent public-utility directory, not affiliated with the State of
                California.
              </p>
            </div>
            <div class="footer-links-col">
              <div class="footer-links-row">
                <a href="/">Search Directory</a>
                <a href="/compare">Compare</a>
                <a href="/insights">Data Atlas</a>
                <a href="/cities">Cities</a>
                <a href="/counties">Counties</a>
                <a href="/guides">Guides</a>
                <a href="/support">Support</a>
                <a href="/privacy">Privacy</a>
                <a href="/terms">Terms</a>
              </div>
              <div class="footer-links-row footer-links-agent">
                <a href="/llms.txt">llms.txt</a>
                <a href="/.well-known/mcp/server-card.json">MCP Card</a>
                <a href="/.well-known/agent-card.json">Agent Card</a>
                <a href="https://glama.ai/mcp/connectors/com.californiaresidentialcarefacility/california-rcfe-catalog">
                  Glama Connector
                </a>
                <a href="/openapi.json">OpenAPI 3.1</a>
              </div>
              <p class="footer-credit">
                Design language modeled on the California State Web Template (Oceanside) with MIT-licensed{" "}
                <span class="mono">@cagov/ds-icons</span>.
              </p>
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
