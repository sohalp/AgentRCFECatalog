/**
 * SSRF-safe HTTPS fetcher for upstream public government datasets.
 * Enforces HTTPS-only, strict hostname allowlist across redirects,
 * timeout bounds, and maximum response byte limits.
 */

export function assertTrustedHttpsUrl(rawUrl: string, allowedHosts: ReadonlySet<string>): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid upstream URL: ${rawUrl}`);
  }
  if (parsed.protocol !== "https:") {
    throw new Error(`Blocked non-HTTPS upstream URL: ${parsed.protocol}`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`Blocked upstream URL with embedded credentials`);
  }
  const host = parsed.hostname.toLowerCase();
  if (!allowedHosts.has(host)) {
    throw new Error(`Blocked untrusted upstream host "${host}" (allowed: ${[...allowedHosts].join(", ")})`);
  }
  return parsed;
}

export async function fetchTrustedText(params: {
  url: string;
  allowedHosts: ReadonlySet<string>;
  accept?: string;
  timeoutMs?: number;
  maxBytes?: number;
}): Promise<{ text: string; finalUrl: string }> {
  const maxBytes = params.maxBytes ?? 50 * 1024 * 1024;
  const maxRedirects = 3;
  let currentUrl = assertTrustedHttpsUrl(params.url, params.allowedHosts).toString();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 60_000);

  try {
    for (let hop = 0; hop <= maxRedirects; hop++) {
      const res = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "AgentRCFECatalog/0.5 (California RCFE Public Data Sync)",
          Accept: params.accept ?? "text/csv,text/plain,application/json,*/*",
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) {
          throw new Error(`HTTP ${res.status} redirect missing Location header from ${currentUrl}`);
        }
        const resolved = new URL(loc, currentUrl).toString();
        currentUrl = assertTrustedHttpsUrl(resolved, params.allowedHosts).toString();
        continue;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText} fetching ${currentUrl}`);
      }

      const contentLength = Number(res.headers.get("content-length") ?? "0");
      if (Number.isFinite(contentLength) && contentLength > maxBytes) {
        throw new Error(`Upstream response exceeded maxBytes (${contentLength} > ${maxBytes})`);
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.byteLength > maxBytes) {
        throw new Error(`Upstream response body exceeded maxBytes (${buf.byteLength} > ${maxBytes})`);
      }

      return { text: buf.toString("utf8"), finalUrl: currentUrl };
    }

    throw new Error(`Too many redirects fetching ${params.url}`);
  } finally {
    clearTimeout(timer);
  }
}
