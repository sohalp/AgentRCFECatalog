export interface RequestAnalyticsMeta {
  userAgent: string | null;
  ip: string | null;
  country: string | null;
  region: string | null;
  origin: string | null;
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

export function classifyAgentFamily(
  userAgent: string | null | undefined,
  clientName?: string | null,
): string {
  const combined = `${clientName ?? ""} ${userAgent ?? ""}`.toLowerCase();
  if (combined.includes("claude") || combined.includes("anthropic")) return "claude";
  if (combined.includes("chatgpt") || combined.includes("oai-searchbot") || combined.includes("openai")) {
    return "chatgpt";
  }
  if (combined.includes("perplexity")) return "perplexity";
  if (combined.includes("cursor")) return "cursor";
  if (combined.includes("gemini") || combined.includes("googlebot") || combined.includes("google-extended")) {
    return "google";
  }
  if (combined.includes("mcp-inspector")) return "mcp-inspector";
  if (combined.includes("bingbot") || combined.includes("applebot") || combined.includes("bot") || combined.includes("crawler")) {
    return "crawler";
  }
  if (combined.includes("mozilla/") || combined.includes("safari") || combined.includes("chrome")) {
    return "browser";
  }
  return "other";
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

  return {
    enabled: true,
    capture(event, properties, meta, waitUntil) {
      const task = (async () => {
        try {
          const distinctId = await computePrivacySafeDistinctId(meta.ip, meta.userAgent);
          const clientName = typeof properties["client_name"] === "string" ? properties["client_name"] : null;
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
