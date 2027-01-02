/**
 * Cloudflare Workers Edge Cache (caches.default) helper for public GET routes.
 *
 * Key design choices:
 * - Never caches POST /mcp, /health, non-GET methods, or non-200 responses.
 * - Encodes Markdown content-negotiation preference (`Accept: text/markdown`) into the
 *   cache key URL so HTML and Markdown variants never collide.
 * - Preserves `Vary: Accept` for downstream clients while storing the cache entry
 *   without `Vary` (avoiding Cloudflare Cache API `Vary` bypass quirks).
 * - Zero Neon Postgres queries are executed on a cache HIT.
 */

export function prefersMarkdownAccept(acceptHeader: string | null): boolean {
  if (!acceptHeader) return false;
  const lower = acceptHeader.toLowerCase();
  if (!lower.includes("text/markdown")) return false;
  if (!lower.includes("text/html")) return true;
  return lower.indexOf("text/markdown") < lower.indexOf("text/html");
}

export function isEdgeCacheableRequest(request: Request): boolean {
  if (request.method !== "GET") return false;
  const url = new URL(request.url);
  if (
    url.pathname === "/health" ||
    url.pathname === "/mcp" ||
    url.pathname === "/pro-access" ||
    url.pathname.endsWith("/claim")
  ) {
    return false;
  }
  return true;
}

/**
 * Allowlist of canonical query parameters that actually affect rendered output.
 * Tracking parameters (utm_*, fbclid, gclid, etc.) and random crawler query noise
 * are stripped from the edge cache key so they never bust caches.default.
 */
const ALLOWED_CACHE_QUERY_PARAMS = new Set([
  "q",
  "query",
  "county",
  "city",
  "zip",
  "lat",
  "lng",
  "radius_miles",
  "facility_type",
  "license_status",
  "min_capacity",
  "max_capacity",
  "alw_only",
  "zero_type_a",
  "max_type_b",
  "dementia_only",
  "hospice_only",
  "non_ambulatory_only",
  "sort_by",
  "limit",
  "offset",
  "scope",
  "ids",
  "event",
  "days",
]);

const CASE_INSENSITIVE_CACHE_PARAMS = new Set([
  "county",
  "city",
  "scope",
  "alw_only",
  "zero_type_a",
  "dementia_only",
  "hospice_only",
  "non_ambulatory_only",
  "sort_by",
  "event",
]);

export function buildEdgeCacheKey(request: Request): Request {
  const url = new URL(request.url);
  const wantsMarkdown = prefersMarkdownAccept(request.headers.get("accept"));
  // Allowlist, normalize, and sort query parameters for higher hit rate across crawler URL permutations
  const normalized: Array<[string, string]> = [];
  for (const [rawKey, rawVal] of url.searchParams.entries()) {
    const key = rawKey.toLowerCase();
    if (!ALLOWED_CACHE_QUERY_PARAMS.has(key)) continue;
    const trimmed = rawVal.trim();
    if (!trimmed) continue;
    const val = CASE_INSENSITIVE_CACHE_PARAMS.has(key) ? trimmed.toLowerCase() : trimmed;
    normalized.push([key, val]);
  }
  normalized.sort(([ka, va], [kb, vb]) => ka.localeCompare(kb) || va.localeCompare(vb));
  const keyUrl = new URL(url.origin + url.pathname);
  for (const [k, v] of normalized) {
    keyUrl.searchParams.append(k, v);
  }
  keyUrl.searchParams.set("__cf_fmt", wantsMarkdown ? "md" : "html");
  return new Request(keyUrl.toString(), { method: "GET" });
}

export function isCacheableResponse(response: Response): boolean {
  if (response.status !== 200) return false;
  const cacheControl = (response.headers.get("cache-control") ?? "").toLowerCase();
  if (!cacheControl || cacheControl.includes("no-store") || cacheControl.includes("private")) {
    return false;
  }
  if (response.headers.has("set-cookie")) {
    return false;
  }
  return true;
}

export interface EdgeCacheStore {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

export async function withEdgeCache(
  request: Request,
  cache: EdgeCacheStore | null | undefined,
  waitUntil: ((promise: Promise<unknown>) => void) | undefined,
  compute: () => Promise<Response>,
): Promise<Response> {
  if (!cache || !isEdgeCacheableRequest(request)) {
    return compute();
  }

  const cacheKey = buildEdgeCacheKey(request);

  try {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const hitHeaders = new Headers(cached.headers);
      const originalVary = hitHeaders.get("x-rcfe-vary");
      if (originalVary) {
        hitHeaders.set("Vary", originalVary);
        hitHeaders.delete("x-rcfe-vary");
      }
      hitHeaders.set("X-Edge-Cache", "HIT");
      return new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers: hitHeaders,
      });
    }
  } catch {
    // Cache read errors must never block serving fresh content
  }

  const fresh = await compute();
  if (!isCacheableResponse(fresh)) {
    return fresh;
  }

  // Buffer body once into an ArrayBuffer instead of teeing ReadableStreams via fresh.clone()
  // (lower V8 CPU overhead inside Cloudflare Workers Free 10ms CPU limit).
  const bodyBuffer = await fresh.arrayBuffer();

  const cacheHeaders = new Headers(fresh.headers);
  const originalVary = cacheHeaders.get("vary");
  if (originalVary) {
    cacheHeaders.set("x-rcfe-vary", originalVary);
    cacheHeaders.delete("vary");
  }
  const toStore = new Response(bodyBuffer, {
    status: fresh.status,
    statusText: fresh.statusText,
    headers: cacheHeaders,
  });

  const putPromise = cache.put(cacheKey, toStore).catch(() => undefined);
  if (waitUntil) {
    waitUntil(putPromise);
  } else {
    void putPromise;
  }

  const clientHeaders = new Headers(fresh.headers);
  clientHeaders.set("X-Edge-Cache", "MISS");
  return new Response(bodyBuffer, {
    status: fresh.status,
    statusText: fresh.statusText,
    headers: clientHeaders,
  });
}
