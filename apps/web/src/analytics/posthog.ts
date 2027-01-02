export type TrafficClass =
  | "human"
  | "ai_assistant"
  | "ai_crawler"
  | "search_crawler"
  | "seo_scraper"
  | "mcp_probe"
  | "other";

export interface RequestAnalyticsMeta {
  userAgent: string | null;
  ip: string | null;
  country: string | null;
  region: string | null;
  origin: string | null;
  /** Optional non-PII authenticated B2B workspace identifier (Stage 2+ cohort retention). */
  workspaceId?: string | null;
}

export interface AnalyticsTracker {
  enabled: boolean;
  capture(
    event: string,
    properties: Record<string, unknown>,
    meta: RequestAnalyticsMeta,
    waitUntil?: (promise: Promise<unknown>) => void,
  ): void;
}

const AI_ASSISTANT_PATTERNS = [
  "claude-user",
  "claude-searchbot",
  "chatgpt-user",
  "oai-searchbot",
  "perplexity-user",
];

const SEO_SCRAPER_PATTERNS = [
  "mj12bot",
  "dataforseobot",
  "ahrefsbot",
  "semrushbot",
  "dotbot",
  "blexbot",
  "elevenlabscrawler",
  "bytespider",
  "petalbot",
  "panscient",
  "l9scan",
  "serankingbacklinksbot",
  "reflectionbot",
];

const AI_CRAWLER_PATTERNS = [
  "gptbot",
  "claudebot",
  "perplexitybot",
  "google-extended",
  "applebot-extended",
  "meta-externalagent",
  "meta-webindexer",
  "amazonbot",
  "duckassistbot",
  "riverbot",
  "keenablebot",
  "shapbot",
  "agentwebmap-bot",
  "actionenginebot",
];

const SEARCH_CRAWLER_PATTERNS = ["googlebot", "googleother", "bingbot", "applebot", "baiduspider"];

const MCP_PROBE_PATTERNS = [
  "probe",
  "liveness",
  "mcpbeat",
  "proofbench",
  "sentineloracle",
  "alalanet-prober",
  "contextdog",
  "glama",
  "talaria",
  "brickbluebot",
  "prongbot",
  "kitscout",
  "mcp-index",
  "mcpwatch",
  "verifymcp",
  "faceabotprobe",
  "eukollab",
  "pippdiscovery",
  "varsel-collector",
  "inite-atlas",
  "agentvalcon",
  "mcptry",
  "sealkeeper",
  "ranksharkbot",
  "moonglade",
  "factanker",
  "reliability-bureau",
  "addrbook-probe",
  "protogrid-probe",
  "beyond-probe",
  "legion-tlog",
  "everymcp",
  "agent2tool-verify",
];

function includesAny(haystack: string, patterns: readonly string[]): boolean {
  return patterns.some((p) => haystack.includes(p));
}

export function classifyAgentFamily(
  userAgent: string | null | undefined,
  clientName?: string | null,
): string {
  const combined = `${clientName ?? ""} ${userAgent ?? ""}`.toLowerCase();
  if (combined.includes("claude") || combined.includes("anthropic")) return "claude";
  if (combined.includes("chatgpt") || combined.includes("oai-searchbot") || combined.includes("openai") || combined.includes("gptbot")) {
    return "chatgpt";
  }
  if (combined.includes("perplexity")) return "perplexity";
  if (combined.includes("cursor")) return "cursor";
  if (
    combined.includes("gemini") ||
    combined.includes("googlebot") ||
    combined.includes("google-extended") ||
    combined.includes("googleother")
  ) {
    return "google";
  }
  if (combined.includes("mcp-inspector")) return "mcp-inspector";
  if (
    includesAny(combined, SEO_SCRAPER_PATTERNS) ||
    combined.includes("bingbot") ||
    combined.includes("applebot") ||
    combined.includes("bot") ||
    combined.includes("crawler") ||
    combined.includes("spider")
  ) {
    return "crawler";
  }
  if (combined.includes("mozilla/") || combined.includes("safari") || combined.includes("chrome")) {
    return "browser";
  }
  return "other";
}

export function classifyTrafficClass(
  userAgent: string | null | undefined,
  clientName?: string | null,
  event?: string,
  toolName?: string | null,
  channel?: string | null,
  contentNegotiated?: boolean,
): TrafficClass {
  const combined = `${clientName ?? ""} ${userAgent ?? ""}`.toLowerCase();

  if (typeof toolName === "string" && toolName.startsWith("__")) {
    return "mcp_probe";
  }
  if (includesAny(combined, AI_ASSISTANT_PATTERNS)) {
    return "ai_assistant";
  }
  if (includesAny(combined, SEO_SCRAPER_PATTERNS)) {
    return "seo_scraper";
  }
  if (includesAny(combined, AI_CRAWLER_PATTERNS)) {
    return "ai_crawler";
  }
  if (includesAny(combined, SEARCH_CRAWLER_PATTERNS)) {
    return "search_crawler";
  }
  if (event === "mcp_initialize" || includesAny(combined, MCP_PROBE_PATTERNS)) {
    return "mcp_probe";
  }
  if (classifyAgentFamily(userAgent, clientName) === "browser") {
    // Disguised Chrome scrapers frequently request .md mirrors or /api/v1 JSON directly
    if (channel === "markdown" || channel === "api" || contentNegotiated === true) {
      return "ai_crawler";
    }
    return "human";
  }
  return "other";
}

export interface PostHogSamplingConfig {
  /** Sample rate (0..1) for bulk AI crawlers like GPTBot / ClaudeBot. Defaults to 0.05 (5%). */
  aiCrawlerSampleRate?: number;
  /** Sample rate (0..1) for Bingbot / Applebot bulk indexing (Googlebot stays 100%). Defaults to 0.1 (10%). */
  bulkSearchCrawlerSampleRate?: number;
  /** Sample rate (0..1) for MCP liveness/registry probes. Defaults to 0.1 (10%). */
  mcpProbeSampleRate?: number;
  /** Whether to drop known SEO/voice scrapers completely. Defaults to true. */
  dropSeoScrapers?: boolean;
}

export function resolveEventSampleRate(
  event: string,
  properties: Record<string, unknown>,
  userAgent: string | null | undefined,
  trafficClass: TrafficClass,
  sampling: PostHogSamplingConfig = {},
): number {
  const toolName = typeof properties["tool_name"] === "string" ? properties["tool_name"] : null;

  // Always drop synthetic MCP auth/nonexistent-tool probes
  if (toolName && toolName.startsWith("__")) {
    return 0;
  }

  // Always drop noisy SEO/voice scrapers (MJ12bot, DataForSeoBot, AhrefsBot, ElevenlabsCrawler, etc.)
  if (trafficClass === "seo_scraper" && (sampling.dropSeoScrapers ?? true)) {
    return 0;
  }

  // Always keep 100% of real MCP tool calls (non-synthetic), live humans, live AI assistants, and direct API clients
  if (
    trafficClass === "human" ||
    trafficClass === "ai_assistant" ||
    trafficClass === "other" ||
    (event === "mcp_tool_called" && trafficClass !== "mcp_probe")
  ) {
    return 1;
  }

  if (trafficClass === "ai_crawler") {
    return sampling.aiCrawlerSampleRate ?? 0.05;
  }

  if (trafficClass === "search_crawler") {
    const uaLower = (userAgent ?? "").toLowerCase();
    // Keep 100% of Googlebot visibility while sampling high-volume Bingbot/Applebot crawls
    if (uaLower.includes("googlebot")) {
      return 1;
    }
    return sampling.bulkSearchCrawlerSampleRate ?? 0.1;
  }

  if (trafficClass === "mcp_probe") {
    return sampling.mcpProbeSampleRate ?? 0.1;
  }

  return 1;
}

export function extractRequestMeta(headers: Headers): RequestAnalyticsMeta {
  const forwarded = headers.get("x-forwarded-for");
  const ip =
    headers.get("cf-connecting-ip") ??
    (forwarded ? forwarded.split(",")[0]?.trim() ?? null : null);

  return {
    userAgent: headers.get("user-agent"),
    ip,
    country: headers.get("cf-ipcountry"),
    region: headers.get("cf-region"),
    origin: headers.get("origin") ?? headers.get("referer"),
  };
}

async function computePrivacySafeDistinctId(ip: string | null, userAgent: string | null): Promise<string> {
  // Daily rotating salt ensures approximate unique daily sessions without storing raw PII IPs
  const daySalt = new Date().toISOString().slice(0, 10);
  const input = `${daySalt}|${ip ?? "anon"}|${userAgent ?? "unknown"}`;
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const hex = Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `anon_${hex}`;
}

export function createPostHogTracker(options: {
  apiKey?: string;
  host?: string;
  fetchImpl?: typeof fetch;
  sampling?: PostHogSamplingConfig;
  randomFn?: () => number;
}): AnalyticsTracker {
  const apiKey = options.apiKey?.trim();
  if (!apiKey) {
    return {
      enabled: false,
      capture: () => undefined,
    };
  }

  const host = (options.host?.trim() || "https://us.i.posthog.com").replace(/\/+$/, "");
  const fetchFn = options.fetchImpl ?? fetch;
  const randomFn = options.randomFn ?? Math.random;

  return {
    enabled: true,
    capture(event, properties, meta, waitUntil) {
      const clientName = typeof properties["client_name"] === "string" ? properties["client_name"] : null;
      const toolName = typeof properties["tool_name"] === "string" ? properties["tool_name"] : null;
      const channel = typeof properties["channel"] === "string" ? properties["channel"] : null;
      const contentNegotiated = properties["content_negotiated"] === true;
      const trafficClass = classifyTrafficClass(
        meta.userAgent,
        clientName,
        event,
        toolName,
        channel,
        contentNegotiated,
      );
      const sampleRate = resolveEventSampleRate(event, properties, meta.userAgent, trafficClass, options.sampling);

      if (sampleRate <= 0 || (sampleRate < 1 && randomFn() >= sampleRate)) {
        return;
      }

      const task = (async () => {
        try {
          const cleanWorkspaceId = meta.workspaceId?.trim();
          const distinctId = cleanWorkspaceId
            ? `ws_${cleanWorkspaceId}`
            : await computePrivacySafeDistinctId(meta.ip, meta.userAgent);
          await fetchFn(`${host}/capture/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              api_key: apiKey,
              event,
              distinct_id: distinctId,
              timestamp: new Date().toISOString(),
              properties: {
                ...properties,
                ai_agent_family: classifyAgentFamily(meta.userAgent, clientName),
                traffic_class: trafficClass,
                sample_rate: sampleRate,
                user_agent: meta.userAgent,
                cf_country: meta.country,
                cf_region: meta.region,
                origin: meta.origin,
                $lib: "agent-rcfe-catalog-edge",
              },
            }),
          });
        } catch {
          // Analytics must never interrupt user or agent requests
        }
      })();

      if (waitUntil) {
        waitUntil(task);
      } else {
        void task;
      }
    },
  };
}
