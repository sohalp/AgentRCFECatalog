import { describe, expect, it, vi } from "vitest";
import { fetchWithLocalCache } from "../cache.js";
import { fetchTrustedText, formatErrorWithCause } from "../http-safe.js";

function makeUndiciConnectTimeoutError(): TypeError {
  const cause = Object.assign(new Error("Connect Timeout Error"), {
    code: "UND_ERR_CONNECT_TIMEOUT",
  });
  return new TypeError("fetch failed", { cause });
}

describe("formatErrorWithCause", () => {
  it("surfaces nested undici cause codes instead of bare 'fetch failed'", () => {
    const err = makeUndiciConnectTimeoutError();
    expect(formatErrorWithCause(err)).toBe(
      "fetch failed (UND_ERR_CONNECT_TIMEOUT: Connect Timeout Error)",
    );
  });

  it("does not duplicate cause details when re-wrapped", () => {
    const inner = makeUndiciConnectTimeoutError();
    const outer = new Error(
      `Failed fetching https://example.gov/data.csv after 4 attempts: ${formatErrorWithCause(inner)}`,
      { cause: inner },
    );
    expect(formatErrorWithCause(outer)).toBe(
      "Failed fetching https://example.gov/data.csv after 4 attempts: fetch failed (UND_ERR_CONNECT_TIMEOUT: Connect Timeout Error)",
    );
  });
});

describe("fetchWithLocalCache retries", () => {
  it("retries transient 'fetch failed' (connect timeout) and succeeds on a later attempt", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(makeUndiciConnectTimeoutError())
      .mockRejectedValueOnce(makeUndiciConnectTimeoutError())
      .mockResolvedValueOnce(
        new Response("col1,col2\n1,2\n", {
          status: 200,
          headers: {
            "content-disposition": 'attachment; filename="ResidentialElderCareFacility01012027.csv"',
          },
        }),
      );

    const res = await fetchWithLocalCache({
      url: "https://www.ccld.dss.ca.gov/transparencyapi/api/DownloadStateData?id=ResidentialElderCareFacility",
      cacheKey: "test_cdss",
      cacheDir: "/tmp/rcfe-test-cache-unused",
      useLocalCache: false,
      ttlHours: 12,
      maxAttempts: 4,
      retryDelayMs: 0,
      fetchImpl: fetchMock,
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(res.content).toBe("col1,col2\n1,2\n");
    expect(res.filename).toBe("ResidentialElderCareFacility01012027.csv");
    expect(res.fromCache).toBe(false);
  });

  it("retries transient HTTP 503 responses and preserves root cause after exhausting attempts", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("Service Unavailable", { status: 503, statusText: "Service Unavailable" }));

    await expect(
      fetchWithLocalCache({
        url: "https://www.ccld.dss.ca.gov/transparencyapi/api/DownloadStateData",
        cacheKey: "test_503",
        cacheDir: "/tmp/rcfe-test-cache-unused",
        useLocalCache: false,
        ttlHours: 12,
        maxAttempts: 3,
        retryDelayMs: 0,
        fetchImpl: fetchMock,
      }),
    ).rejects.toThrow(/after 3 attempts: HTTP 503 Service Unavailable/);

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not retry non-retryable HTTP 404 responses even if URL contains 'timeout'", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("Not Found", { status: 404, statusText: "Not Found" }));

    await expect(
      fetchWithLocalCache({
        url: "https://www.ccld.dss.ca.gov/timeout/missing.csv",
        cacheKey: "test_404",
        cacheDir: "/tmp/rcfe-test-cache-unused",
        useLocalCache: false,
        ttlHours: 12,
        maxAttempts: 4,
        retryDelayMs: 0,
        fetchImpl: fetchMock,
      }),
    ).rejects.toThrow(/HTTP 404 Not Found/);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("includes underlying cause code when all network attempts fail", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValue(makeUndiciConnectTimeoutError());

    await expect(
      fetchWithLocalCache({
        url: "https://www.ccld.dss.ca.gov/transparencyapi/api/DownloadStateData",
        cacheKey: "test_timeout_exhausted",
        cacheDir: "/tmp/rcfe-test-cache-unused",
        useLocalCache: false,
        ttlHours: 12,
        maxAttempts: 3,
        retryDelayMs: 0,
        fetchImpl: fetchMock,
      }),
    ).rejects.toThrow(/after 3 attempts: fetch failed \(UND_ERR_CONNECT_TIMEOUT: Connect Timeout Error\)/);

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("fetchTrustedText retries", () => {
  it("retries transient network errors and still blocks untrusted redirects without retrying", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(makeUndiciConnectTimeoutError())
      .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }));

    const result = await fetchTrustedText({
      url: "https://www.ccld.dss.ca.gov/transparencyapi/api/FacilityDetail/123456789",
      allowedHosts: new Set(["www.ccld.dss.ca.gov"]),
      maxAttempts: 3,
      retryDelayMs: 0,
      fetchImpl: fetchMock,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.text).toBe('{"ok":true}');

    const redirectMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: "https://evil.example.com/steal" },
      }),
    );

    await expect(
      fetchTrustedText({
        url: "https://www.ccld.dss.ca.gov/transparencyapi/api/FacilityDetail/123456789",
        allowedHosts: new Set(["www.ccld.dss.ca.gov"]),
        maxAttempts: 3,
        retryDelayMs: 0,
        fetchImpl: redirectMock,
      }),
    ).rejects.toThrow(/Blocked untrusted upstream host "evil.example.com"/);

    expect(redirectMock).toHaveBeenCalledTimes(1);
  });
});
