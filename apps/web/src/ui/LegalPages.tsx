import { CaIcon } from "./CaIcons.js";

export function PrivacyPage() {
  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <span>Privacy Policy</span>
      </nav>

      <article class="panel guide-prose">
        <h1>Privacy Policy</h1>
        <p class="lead">
          California RCFE Catalog is built as a free, open public-utility directory. Families and AI assistants can
          search, compare, and verify all 13,380+ California senior care records with zero user accounts, zero
          registration walls, and zero commercial lead selling.
        </p>
        <span class="badge badge-neutral mono">Effective December 2026</span>

        <hr style="border:none;border-top:1px solid var(--border-hairline);margin:1.25rem 0;" />

        <section style="margin-bottom:1.5rem;">
          <h2>1. Zero Family Accounts &amp; Zero Lead Brokerage</h2>
          <p>
            You never need to enter a name, phone number, email address, or care budget to browse facilities, inspect
            Title 22 citations, compare homes side-by-side, or query our public REST API and Remote MCP server
            (<code>/mcp</code>). We do not sell, rent, or broker family inquiries to third-party senior-living
            referral agencies.
          </p>
        </section>

        <section style="margin-bottom:1.5rem;">
          <h2>2. Anonymous Operational Analytics</h2>
          <p>
            To keep our free Cloudflare Workers and PostgreSQL infrastructure healthy and understand which California
            counties families need most, we record privacy-safe, aggregated page and API telemetry (such as searched
            city/county filters, response latency, and AI client user-agent type). We do not set cross-site
            advertising cookies, run third-party ad trackers, or link search filters to personally identifiable
            information (PII).
          </p>
        </section>

        <section style="margin-bottom:1.5rem;">
          <h2>3. Local Browser Comparison Tray</h2>
          <p>
            When you click <strong>+ Compare</strong> on facility cards, your selected CDSS license numbers are stored
            locally in your own browser (<code>sessionStorage</code>) so your shortlist stays intact while you browse.
            Clearing your tray or browser storage removes it immediately.
          </p>
        </section>

        <section style="margin-bottom:1.5rem;">
          <h2>4. Voluntary Facility Operator Claim Requests</h2>
          <p>
            If you are an RCFE licensee, administrator, or authorized representative who voluntarily submits the{" "}
            <strong>Claim Listing</strong> form (<code>/facility/:id/claim</code>), we collect only the business
            contact details you submit (name, role, work email, direct phone, and optional open-bed or care-specialty
            notes) solely to verify ownership against official California CDSS records and publish approved factual
            updates. To prevent abuse, request IPs are stored only as one-way salted SHA-256 hashes for rate limiting
            and never as raw IP addresses.
          </p>
        </section>

        <section style="margin-bottom:1.5rem;">
          <h2>5. Public California Government Source Data</h2>
          <p>
            All facility licensing statuses, capacity numbers, addresses, licensee names, administrator names,
            inspection dates, complaint counts, Title 22 citation codes, clinical clearances, Medi-Cal Assisted
            Living Waiver (ALW) rosters, acute-care hospital locations, and county senior demographics are public
            government records published by California CDSS CCLD, California DHCS, California HCAI / CHHS, and the
            U.S. Census Bureau. See our live <a href="/sources">Data Sources &amp; Verification ledger</a> for exact
            dataset URLs, sync timestamps, and SHA-256 checksums.
          </p>
        </section>

        <section style="margin-bottom:0;">
          <h2>6. Privacy &amp; Data Deletion Requests</h2>
          <p style="margin-bottom:0;">
            To request correction or removal of a submitted operator claim record, or for any privacy questions,
            contact{" "}
            <a href="mailto:claims@californiaresidentialcarefacility.com">
              claims@californiaresidentialcarefacility.com
            </a>{" "}
            or visit our <a href="/support">Support &amp; Data Verification page</a>.
          </p>
        </section>
      </article>
    </>
  );
}

export function TermsPage() {
  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <span>Terms of Use</span>
      </nav>

      <article class="panel guide-prose">
        <h1>Terms of Use</h1>
        <p class="lead">
          By accessing California RCFE Catalog, its public REST API, Markdown mirrors, or Remote MCP server, you
          acknowledge the public-record provenance and independent informational scope described below.
        </p>
        <span class="badge badge-neutral mono">Effective December 2026</span>

        <hr style="border:none;border-top:1px solid var(--border-hairline);margin:1.25rem 0;" />

        <section style="margin-bottom:1.5rem;">
          <h2>1. Independent Public Directory (Not a State Agency)</h2>
          <p>
            California RCFE Catalog (<code>californiaresidentialcarefacility.com</code>) is an independent open-data
            directory and compliance tool. It is <strong>not</strong> affiliated with, endorsed by, or operated by the
            State of California, the California Department of Social Services (CDSS), or the Department of Health Care
            Services (DHCS).
          </p>
        </section>

        <section style="margin-bottom:1.5rem;">
          <h2>2. Informational Use &amp; Mandatory Official Verification</h2>
          <p>
            We sync facility records daily from public CDSS CCLD and DHCS Medi-Cal ALW datasets and map Title 22 /
            California Health &amp; Safety Code citation summaries deterministically from official statute codes
            (never LLM-generated). However, state agencies update inspection narratives, plans of correction, and
            license actions continuously. Before making any senior-care placement, medical, or legal decision, always
            verify current license standing and full LIC 809 inspection reports directly on the{" "}
            <a href="https://www.ccld.dss.ca.gov/carefacilitysearch/" rel="noopener noreferrer" target="_blank">
              official CDSS Community Care Licensing portal
            </a>
            . Nothing on this site constitutes medical, legal, or placement advice.
          </p>
        </section>

        <section style="margin-bottom:1.5rem;">
          <h2>3. California Statutory Guardrails</h2>
          <p>
            In compliance with California Health &amp; Safety Code § 1569.47 and federal Anti-Kickback principles,
            non-Licensed facilities (Pending, Probation, Closed) and Medi-Cal Assisted Living Waiver (ALW) providers
            are strictly flagged as non-commercial public records (<code>can_route_paid_leads: false</code>). Official
            CDSS probation notices and inspection histories can never be paid to hide, alter, or remove.
          </p>
        </section>

        <section style="margin-bottom:1.5rem;">
          <h2>4. Fair Use of Public API &amp; Remote MCP Server</h2>
          <p>
            Human visitors, care navigators, researchers, and live AI assistants (ChatGPT, Claude, Gemini, Perplexity,
            and custom MCP clients) are welcome to use our public endpoints free of charge. Automated scraping that
            attempts to overload the service, bypass rate limits, or misrepresent official CDSS records is prohibited.
          </p>
        </section>

        <section style="margin-bottom:0;">
          <h2>5. Open-Source Attribution &amp; Warranty Disclaimer</h2>
          <p style="margin-bottom:0;">
            This service is provided &ldquo;as is&rdquo; without warranties of completeness or uninterrupted
            availability. UI icons include MIT-licensed vector assets from <code>@cagov/ds-icons</code>. For
            questions or corrections, see our <a href="/support">Support page</a>.
          </p>
        </section>
      </article>
    </>
  );
}

export function SupportPage(props: { baseUrl: string }) {
  return (
    <>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Directory</a> / <span>Support &amp; Verification</span>
      </nav>

      <h1>Support, Data Verification &amp; AI Integrations</h1>
      <p class="lead">
        Need help verifying a facility record, reporting a data discrepancy, claiming an RCFE listing, or connecting
        an AI assistant like ChatGPT or Claude? Use the verified channels below.
      </p>

      <div class="dossier-grid">
        <div>
          <section class="panel guide-prose" aria-labelledby="support-families-heading">
            <h2 id="support-families-heading">For Families &amp; Care Navigators</h2>
            <p>
              Every facility dossier links directly to its authoritative California state inspection page on{" "}
              <code>ccld.dss.ca.gov</code>. For live dataset SHA-256 checksums, sync timestamps, and field-by-field
              methodology across CDSS, DHCS, CA HCAI, and U.S. Census feeds, inspect our{" "}
              <a href="/sources">Data Sources &amp; Verification page</a>. Because California RCFE Catalog mirrors
              official state agency exports automatically, we cannot manually edit official license status, capacity,
              or inspection citations.
            </p>
            <ul class="citation-list">
              <li>
                <strong>Check official LIC 809 inspection reports:</strong> Open any facility dossier and click{" "}
                <strong>Official CDSS Record</strong>, or search directly at{" "}
                <a href="https://www.ccld.dss.ca.gov/carefacilitysearch/" rel="noopener noreferrer" target="_blank">
                  ccld.dss.ca.gov/carefacilitysearch
                </a>
                .
              </li>
              <li>
                <strong>File an urgent safety complaint in California:</strong> Contact the California CDSS Community
                Care Licensing Division Complaint Hotline at <span class="mono">1-844-538-8766</span> or your local
                Long-Term Care Ombudsman at <span class="mono">1-800-231-4024</span>.
              </li>
              <li>
                <strong>Report a website bug or geocoding issue:</strong> Email{" "}
                <a href="mailto:claims@californiaresidentialcarefacility.com">
                  claims@californiaresidentialcarefacility.com
                </a>{" "}
                with the 9-digit CDSS Facility Number, or open an issue on{" "}
                <a
                  href="https://github.com/sohalp/AgentRCFECatalog/issues"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  GitHub (sohalp/AgentRCFECatalog)
                </a>
                .
              </li>
            </ul>
          </section>

          <section class="panel guide-prose" aria-labelledby="support-operators-heading">
            <h2 id="support-operators-heading">For RCFE Licensees &amp; Administrators</h2>
            <p>
              To share live open-bed availability, room rate ranges, or specialty care capabilities (such as memory
              care, hospice waiver, or awake night staff) at <strong>$0 move-in commission</strong>, search for your
              home in the <a href="/">directory</a>, open your facility dossier, and click{" "}
              <strong>Claim This Listing &amp; Post Open Beds</strong>.
            </p>
            <p style="margin-bottom:0;">
              Every operator claim is verified by calling the official phone number registered with California CDSS.
              For claim support, email{" "}
              <a href="mailto:claims@californiaresidentialcarefacility.com">
                claims@californiaresidentialcarefacility.com
              </a>
              .
            </p>
          </section>

          <section class="panel guide-prose" aria-labelledby="support-ai-heading">
            <h2 id="support-ai-heading">For AI Assistants, ChatGPT, Claude &amp; Developers</h2>
            <p>
              California RCFE Catalog exposes a free, public, read-only Streamable HTTP Remote MCP server with
              interactive MCP Apps UI widgets (<code>@modelcontextprotocol/ext-apps</code>), plus OpenAPI 3.1,
              Markdown mirrors, Chrome WebMCP, and an A2A Agent Card:
            </p>
            <dl class="kv-list">
              <dt>Remote MCP Endpoint</dt>
              <dd class="mono">{`${props.baseUrl}/mcp`}</dd>
              <dt>MCP Server Card (SEP-2127)</dt>
              <dd>
                <a class="mono" href="/.well-known/mcp/server-card.json">
                  /.well-known/mcp/server-card.json
                </a>
              </dd>
              <dt>A2A Agent Card</dt>
              <dd>
                <a class="mono" href="/.well-known/agent-card.json">
                  /.well-known/agent-card.json
                </a>
              </dd>
              <dt>OpenAPI 3.1 Spec</dt>
              <dd>
                <a class="mono" href="/openapi.json">
                  /openapi.json
                </a>
              </dd>
              <dt>Agent Index</dt>
              <dd>
                <a class="mono" href="/llms.txt">
                  /llms.txt
                </a>
              </dd>
              <dt>Authentication</dt>
              <dd>None required (public read-only California state data)</dd>
            </dl>
          </section>
        </div>

        <aside aria-label="Direct contact and policies">
          <section class="claim-card">
            <h2>Direct Contact</h2>
            <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:0.25rem;">
              For data corrections, operator verification, or directory partner inquiries:
            </p>
            <p style="margin:0.5rem 0 1rem;">
              <a class="btn-primary" href="mailto:claims@californiaresidentialcarefacility.com" style="width:100%;">
                Email Support Team
              </a>
            </p>
            <div class="card-footer-links" style="justify-content:space-between;">
              <a href="/privacy">Privacy Policy</a>
              <a href="/terms">Terms of Use</a>
              <a href="https://github.com/sohalp/AgentRCFECatalog" rel="noopener noreferrer" target="_blank">
                <span>Source Code</span>
                <CaIcon name="external-link" size="xs" />
              </a>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
