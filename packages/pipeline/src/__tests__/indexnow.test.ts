import { describe, expect, it, vi } from "vitest";
import { buildIndexNowBatches, submitIndexNowUrls } from "../indexnow.js";

describe("IndexNow batch builder & publisher", () => {
  it("deduplicates URLs, filters foreign hosts, and splits batches cleanly", () => {
    const batches = buildIndexNowBatches({
      baseUrl: "https://californiaresidentialcarefacility.com",
      key: "e0a4c59ae7d1911a5fd17ccd9406dabd",
      batchSize: 2,
      urls: [
        "https://californiaresidentialcarefacility.com/",
        "https://californiaresidentialcarefacility.com/",
        "/city/rocklin",
        "https://evil.example.com/phish",
        "/guides/type-a-vs-type-b-citations",
      ],
    });

    expect(batches).toHaveLength(2);
    expect(batches[0]).toEqual({
      host: "californiaresidentialcarefacility.com",
      key: "e0a4c59ae7d1911a5fd17ccd9406dabd",
      keyLocation: "https://californiaresidentialcarefacility.com/e0a4c59ae7d1911a5fd17ccd9406dabd.txt",
      urlList: [
        "https://californiaresidentialcarefacility.com/",
        "https://californiaresidentialcarefacility.com/city/rocklin",
      ],
    });
    expect(batches[1]?.urlList).toEqual([
      "https://californiaresidentialcarefacility.com/guides/type-a-vs-type-b-citations",
    ]);
  });

  it("supports dry-run mode without network calls and posts valid JSON in live mode", async () => {
    const dryRes = await submitIndexNowUrls({
      baseUrl: "https://californiaresidentialcarefacility.com",
      key: "e0a4c59ae7d1911a5fd17ccd9406dabd",
      urls: ["/", "/city/rocklin"],
      dryRun: true,
    });
    expect(dryRes.dryRun).toBe(true);
    expect(dryRes.totalUrls).toBe(2);
    expect(dryRes.batches[0]?.status).toBeNull();

    const mockFetch = vi.fn(async () => new Response("", { status: 200 })) as unknown as typeof fetch;
    const liveRes = await submitIndexNowUrls({
      baseUrl: "https://californiaresidentialcarefacility.com",
      key: "e0a4c59ae7d1911a5fd17ccd9406dabd",
      urls: ["/", "/city/rocklin"],
      fetchImpl: mockFetch,
    });
    expect(liveRes.batches[0]?.status).toBe(200);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
