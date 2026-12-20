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
  if (url.pathname === "/health" || url.pathname === "/mcp" || url.pathname.endsWith("/claim")) {
    return false;
  }
  return true;
}

export function buildEdgeCacheKey(request: Request): Request {
  const url = new URL(request.url);
  const wantsMarkdown = prefersMarkdownAccept(request.headers.get("accept"));
  // Sort query parameters for higher hit rate across crawler URL permutations
  const sorted = [...url.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b));
  const keyUrl = new URL(url.origin + url.pathname);
  for (const [k, v] of sorted) {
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
