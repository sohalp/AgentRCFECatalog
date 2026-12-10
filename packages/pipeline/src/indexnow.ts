import {
  facilities,
  facilityChangeEvents,
  listActiveCities,
  slugifyPlaceName,
  type DbClient,
} from "@rcfe/db";
import { and, desc, eq, gte, inArray, isNotNull } from "drizzle-orm";

export const DEFAULT_INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
export const INDEXNOW_MAX_BATCH_SIZE = 10_000;

export interface IndexNowBatchPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

export interface IndexNowSubmitResult {
  host: string;
  endpoint: string;
  dryRun: boolean;
  totalUrls: number;
  batches: Array<{
    count: number;
    status: number | null;
    ok: boolean;
    sampleUrls: string[];
  }>;
}

export function buildIndexNowBatches(params: {
  baseUrl: string;
  key: string;
  urls: ReadonlyArray<string>;
  batchSize?: number;
}): IndexNowBatchPayload[] {
  const parsedBase = new URL(params.baseUrl);
  const host = parsedBase.host;
  const origin = parsedBase.origin;
  const cleanKey = params.key.trim();
  const keyLocation = `${origin}/${cleanKey}.txt`;
  const maxBatch = Math.min(Math.max(params.batchSize ?? INDEXNOW_MAX_BATCH_SIZE, 1), INDEXNOW_MAX_BATCH_SIZE);

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const raw of params.urls) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    let normalized: string;
    try {
      const u = new URL(trimmed, origin);
      if (u.host !== host) continue;
      normalized = u.toString();
    } catch {
      continue;
    }
    if (!seen.has(normalized)) {
      seen.add(normalized);
      unique.push(normalized);
    }
  }

  const batches: IndexNowBatchPayload[] = [];
  for (let i = 0; i < unique.length; i += maxBatch) {
    batches.push({
      host,
      key: cleanKey,
      keyLocation,
      urlList: unique.slice(i, i + maxBatch),
    });
  }
  return batches;
}

export async function submitIndexNowUrls(params: {
  baseUrl: string;
  key: string;
  urls: ReadonlyArray<string>;
  endpoint?: string;
  dryRun?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<IndexNowSubmitResult> {
  const endpoint = params.endpoint ?? DEFAULT_INDEXNOW_ENDPOINT;
  const parsedBase = new URL(params.baseUrl);
  const batches = buildIndexNowBatches({
    baseUrl: params.baseUrl,
    key: params.key,
    urls: params.urls,
  });

  const result: IndexNowSubmitResult = {
    host: parsedBase.host,
    endpoint,
    dryRun: Boolean(params.dryRun),
    totalUrls: batches.reduce((acc, b) => acc + b.urlList.length, 0),
    batches: [],
  };

  const fetchFn = params.fetchImpl ?? fetch;

  for (const batch of batches) {
    if (params.dryRun) {
      result.batches.push({
        count: batch.urlList.length,
        status: null,
        ok: true,
        sampleUrls: batch.urlList.slice(0, 5),
      });
      continue;
    }

    const res = await fetchFn(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify(batch),
    });

    // IndexNow returns 200 OK or 202 Accepted on valid submissions.
    const ok = res.status === 200 || res.status === 202;
    if (!ok) {
      const bodyText = await res.text().catch(() => "");
      throw new Error(`IndexNow submission failed (HTTP ${res.status}): ${bodyText.slice(0, 200)}`);
    }

    result.batches.push({
      count: batch.urlList.length,
      status: res.status,
      ok,
      sampleUrls: batch.urlList.slice(0, 5),
    });
  }

  return result;
}

const CORE_PATHS = [
  "/",
  "/cities",
  "/counties",
  "/guides",
  "/guides/type-a-vs-type-b-citations",
  "/guides/medi-cal-assisted-living-waiver-alw",
  "/guides/board-and-care-vs-assisted-living-california",
];

export async function collectBootstrapIndexNowUrls(
  db: DbClient,
  baseUrl: string,
  options: { facilityLimit?: number; allFacilities?: boolean } = {},
): Promise<string[]> {
  const origin = new URL(baseUrl).origin;
  const urls: string[] = CORE_PATHS.map((p) => `${origin}${p}`);

  const [cities, countyRows] = await Promise.all([
    listActiveCities(db, 1000),
    db
      .selectDistinct({ county: facilities.county })
      .from(facilities)
      .where(isNotNull(facilities.county)),
  ]);

  for (const row of countyRows) {
    if (!row.county) continue;
    const slug = slugifyPlaceName(row.county);
    if (slug) urls.push(`${origin}/county/${slug}`);
  }

  for (const city of cities) {
    urls.push(`${origin}/city/${city.slug}`);
  }

  const limit = options.allFacilities ? 20_000 : (options.facilityLimit ?? 500);
  const facQuery = options.allFacilities
    ? db
        .select({ id: facilities.cdssFacilityNumber })
        .from(facilities)
        .orderBy(desc(facilities.updatedAt))
        .limit(limit)
    : db
        .select({ id: facilities.cdssFacilityNumber })
        .from(facilities)
        .where(
          and(
            eq(facilities.licenseStatus, "Licensed"),
            inArray(facilities.county, ["PLACER", "SACRAMENTO", "EL DORADO"]),
          ),
        )
        .orderBy(desc(facilities.acceptsAlwMediCal), desc(facilities.updatedAt))
        .limit(limit);

  const facRows = await facQuery;
  for (const row of facRows) {
    urls.push(`${origin}/facility/${row.id}`);
  }

  return urls;
}

export async function collectChangedIndexNowUrls(
  db: DbClient,
  baseUrl: string,
  sinceHours = 26,
): Promise<string[]> {
  const origin = new URL(baseUrl).origin;
  const cutoff = new Date(Date.now() - sinceHours * 60 * 60 * 1000);

  const rows = await db
    .selectDistinct({
      id: facilityChangeEvents.cdssFacilityNumber,
      city: facilities.city,
      county: facilities.county,
    })
    .from(facilityChangeEvents)
    .innerJoin(facilities, eq(facilityChangeEvents.cdssFacilityNumber, facilities.cdssFacilityNumber))
    .where(gte(facilityChangeEvents.detectedAt, cutoff));

  if (rows.length === 0) return [];

  const urls = new Set<string>([`${origin}/`, `${origin}/cities`, `${origin}/counties`]);
  for (const row of rows) {
    urls.add(`${origin}/facility/${row.id}`);
    if (row.city) {
      const citySlug = slugifyPlaceName(row.city);
      if (citySlug) urls.add(`${origin}/city/${citySlug}`);
    }
    if (row.county) {
      const countySlug = slugifyPlaceName(row.county);
      if (countySlug) urls.add(`${origin}/county/${countySlug}`);
    }
  }
  return [...urls];
}
