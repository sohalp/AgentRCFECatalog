/**
 * SSRF-safe HTTPS fetcher for upstream public government datasets.
 * Enforces HTTPS-only, strict hostname allowlist across redirects,
 * timeout bounds, transient retry with backoff, and maximum response byte limits.
 */

const RETRYABLE_ERROR_CODES = new Set([
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
  "UND_ERR_SOCKET",
  "UND_ERR_CLOSED",
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EAI_AGAIN",
  "ENOTFOUND",
  "EPIPE",
  "EHOSTUNREACH",
  "ENETUNREACH",
]);

export class NonRetryableFetchError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "NonRetryableFetchError";
  }
}

export function formatErrorWithCause(err: unknown): string {
  if (!(err instanceof Error)) {
    return String(err);
  }
  const parts: string[] = [];
  let current: unknown = err;
  const seen = new Set<unknown>();
  for (let depth = 0; depth < 5 && current !== undefined && current !== null; depth++) {
    if (seen.has(current)) break;
    seen.add(current);
    if (current instanceof Error) {
      const code = (current as Error & { code?: unknown }).code;
      const prefix = typeof code === "string" && code.length > 0 ? `${code}: ` : "";
      const text = `${prefix}${current.message}`;
      if (text && !parts.some((p) => p.includes(text))) {
        parts.push(text);
      }
      current = (current as Error & { cause?: unknown }).cause;
    } else if (typeof current === "object" && "message" in current) {
      const obj = current as { code?: unknown; message?: unknown };
      const prefix = typeof obj.code === "string" && obj.code.length > 0 ? `${obj.code}: ` : "";
      const text = `${prefix}${String(obj.message ?? "")}`;
      if (text && !parts.some((p) => p.includes(text))) {
        parts.push(text);
      }
      break;
    } else {
      const text = String(current);
      if (text && !parts.some((p) => p.includes(text))) {
        parts.push(text);
      }
      break;
    }
  }
  if (parts.length <= 1) {
    return parts[0] ?? err.message;
  }
  return `${parts[0]} (${parts.slice(1).join(" -> ")})`;
}

export function isRetryableHttpStatus(status: number): boolean {
  return status === 408 || status === 429 || (status >= 500 && status <= 599);
}

export function isRetryableFetchError(err: unknown): boolean {
  if (err instanceof NonRetryableFetchError) return false;
  if (!(err instanceof Error)) return false;
  if (err.name === "AbortError" || err.name === "TimeoutError") return true;

  let current: unknown = err;
  const seen = new Set<unknown>();
  for (let depth = 0; depth < 5 && current !== undefined && current !== null; depth++) {
    if (seen.has(current)) break;
    seen.add(current);
    if (typeof current === "object") {
      const code = (current as { code?: unknown }).code;
      if (typeof code === "string" && RETRYABLE_ERROR_CODES.has(code)) {
        return true;
      }
      const name = (current as { name?: unknown }).name;
      if (name === "AbortError" || name === "TimeoutError") {
        return true;
      }
      const msg = (current as { message?: unknown }).message;
      if (
        typeof msg === "string" &&
        /fetch failed|network|socket|timeout|timed out|ECONNRESET|ETIMEDOUT|other side closed/i.test(
          msg,
        )
      ) {
        return true;
      }
      current = (current as { cause?: unknown }).cause;
    } else {
      break;
    }
  }
  return false;
}

export function sleepMs(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function assertTrustedHttpsUrl(rawUrl: string, allowedHosts: ReadonlySet<string>): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new NonRetryableFetchError(`Invalid upstream URL: ${rawUrl}`);
  }
  if (parsed.protocol !== "https:") {
    throw new NonRetryableFetchError(`Blocked non-HTTPS upstream URL: ${parsed.protocol}`);
  }
  if (parsed.username || parsed.password) {
    throw new NonRetryableFetchError(`Blocked upstream URL with embedded credentials`);
  }
  const host = parsed.hostname.toLowerCase();
  if (!allowedHosts.has(host)) {
    throw new NonRetryableFetchError(
      `Blocked untrusted upstream host "${host}" (allowed: ${[...allowedHosts].join(", ")})`,
    );
  }
  return parsed;
}

export async function fetchTrustedText(params: {
  url: string;
  allowedHosts: ReadonlySet<string>;
  accept?: string;
  timeoutMs?: number;
  maxBytes?: number;
  maxAttempts?: number;
  retryDelayMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<{ text: string; finalUrl: string }> {
  const maxBytes = params.maxBytes ?? 50 * 1024 * 1024;
  const maxRedirects = 3;
  const maxAttempts = Math.max(1, params.maxAttempts ?? 3);
  const retryDelayMs = Math.max(0, params.retryDelayMs ?? 1500);
  const fetchFn = params.fetchImpl ?? fetch;
  const initialUrl = assertTrustedHttpsUrl(params.url, params.allowedHosts).toString();

  let lastErr: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let currentUrl = initialUrl;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 60_000);

    try {
      let completed = false;
      for (let hop = 0; hop <= maxRedirects; hop++) {
        const res = await fetchFn(currentUrl, {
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
            throw new NonRetryableFetchError(
              `HTTP ${res.status} redirect missing Location header from ${currentUrl}`,
            );
          }
          const resolved = new URL(loc, currentUrl).toString();
          currentUrl = assertTrustedHttpsUrl(resolved, params.allowedHosts).toString();
          continue;
        }

        if (!res.ok) {
          const httpMsg = `HTTP ${res.status} ${res.statusText} fetching ${currentUrl}`;
          if (isRetryableHttpStatus(res.status)) {
            throw new Error(httpMsg);
          }
          throw new NonRetryableFetchError(httpMsg);
        }

        const contentLength = Number(res.headers.get("content-length") ?? "0");
        if (Number.isFinite(contentLength) && contentLength > maxBytes) {
          throw new NonRetryableFetchError(
            `Upstream response exceeded maxBytes (${contentLength} > ${maxBytes})`,
          );
        }

        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.byteLength > maxBytes) {
          throw new NonRetryableFetchError(
            `Upstream response body exceeded maxBytes (${buf.byteLength} > ${maxBytes})`,
          );
        }

        completed = true;
        return { text: buf.toString("utf8"), finalUrl: currentUrl };
      }

      if (!completed) {
        throw new NonRetryableFetchError(`Too many redirects fetching ${params.url}`);
      }
    } catch (err) {
      lastErr = err;
      const retryable =
        !(err instanceof NonRetryableFetchError) &&
        (isRetryableFetchError(err) ||
          (err instanceof Error && /^HTTP (?:408|429|5\d\d)\b/.test(err.message)));

      if (!retryable || attempt === maxAttempts) {
        if (err instanceof NonRetryableFetchError) {
          throw err;
        }
        const detail = formatErrorWithCause(err);
        throw new Error(
          attempt > 1
            ? `Failed fetching ${currentUrl} after ${attempt} attempts: ${detail}`
            : `Failed fetching ${currentUrl}: ${detail}`,
          { cause: err },
        );
      }

      const delay = retryDelayMs * 2 ** (attempt - 1);
      console.warn(
        `[fetch] Attempt ${attempt}/${maxAttempts} failed for ${currentUrl}: ${formatErrorWithCause(err)}; retrying in ${delay}ms...`,
      );
      await sleepMs(delay);
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(
    `Failed fetching ${params.url} after ${maxAttempts} attempts: ${formatErrorWithCause(lastErr)}`,
    { cause: lastErr },
  );
}
