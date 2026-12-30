import { facilities, facilityChangeEvents, syncRuns, type DbClient } from "@rcfe/db";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { sha256Hex } from "../cache.js";
import type { PipelineConfig } from "../config.js";
import { fetchTrustedText } from "../http-safe.js";

const CDSS_DETAIL_ALLOWED_HOSTS = new Set(["www.ccld.dss.ca.gov"]);

export interface ParsedClinicalClearances {
  dementiaCareCleared: boolean;
  delayedEgressApproved: boolean;
  hospiceWaiverApproved: boolean;
  hospiceWaiverCapacity: number | null;
  nonAmbulatoryCapacity: number | null;
  bedriddenCapacity: number | null;
  clientServedCodes: string[];
  cdssClearanceComments: string | null;
  districtOfficeName: string | null;
  districtOfficePhone: string | null;
  clinicalSourceHash: string;
}

export interface ClinicalSyncSummary {
  syncRunId: number;
  attempted: number;
  succeeded: number;
  failed: number;
  changed: number;
  unchanged: number;
  dementiaClearedCount: number;
  hospiceWaiverCount: number;
  nonAmbulatoryCount: number;
  eventDrivenCount: number;
  rollingQueueCount: number;
}

const WORD_NUMBERS: Record<string, number> = {
  ONE: 1,
  TWO: 2,
  THREE: 3,
  FOUR: 4,
  FIVE: 5,
  SIX: 6,
  SEVEN: 7,
  EIGHT: 8,
  NINE: 9,
  TEN: 10,
  TWELVE: 12,
  FIFTEEN: 15,
  TWENTY: 20,
};

function cleanNullable(val: unknown): string | null {
  if (val === undefined || val === null) return null;
  const s = String(val).replace(/\s+/g, " ").trim();
  return s.length > 0 ? s : null;
}

/**
 * Reconstructs CDSS FacilityDetail COMMENTS + COMMENTS2 cleanly:
 * - Handles mid-word 200-char wrapping (e.g. "FOR FO" + "UR (4) RESIDENTS.")
 * - Avoids duplicating COMMENTS2 when CDSS repeats a suffix of COMMENTS
 */
export function mergeCdssComments(comments1Raw: unknown, comments2Raw: unknown): string | null {
  const raw1 = typeof comments1Raw === "string" ? comments1Raw.trimEnd() : "";
  const raw2 = typeof comments2Raw === "string" ? comments2Raw.trim() : "";

  const norm1 = raw1.replace(/\s+/g, " ").trim();
  const norm2 = raw2.replace(/\s+/g, " ").trim();

  if (!norm1 && !norm2) return null;
  if (!norm2) return norm1;
  if (!norm1) return norm2;

  const compact1 = norm1.replace(/[\s,.-]+/g, "").toUpperCase();
  const compact2 = norm2.replace(/[\s,.-]+/g, "").toUpperCase();
  if (compact1.includes(compact2)) {
    return norm1;
  }

  // Mid-word wrap detection: raw1 ends with a letter and raw2 starts with a letter (no trailing space)
  const endsWithLetter = /[A-Za-z]$/.test(raw1);
  const startsWithLetter = /^[A-Za-z]/.test(raw2);
  const joined = endsWithLetter && startsWithLetter ? `${raw1}${raw2}` : `${raw1} ${raw2}`;
  return joined.replace(/\s+/g, " ").trim();
}

function parseNumberToken(token: string | undefined): number | null {
  if (!token) return null;
  const clean = token.replace(/[(),]/g, "").trim().toUpperCase();
  if (/^\d+$/.test(clean)) {
    const n = Number.parseInt(clean, 10);
    return Number.isFinite(n) && n >= 0 && n <= 2000 ? n : null;
  }
  return WORD_NUMBERS[clean] ?? null;
}

function extractCapacityNear(
  text: string,
  patterns: ReadonlyArray<RegExp>,
  maxFacilityCapacity?: number | null,
): number | null {
  for (const re of patterns) {
    const match = text.match(re);
    if (!match) continue;
    for (let i = 1; i < match.length; i++) {
      const parsed = parseNumberToken(match[i]);
      if (parsed !== null) {
        if (
          maxFacilityCapacity &&
          maxFacilityCapacity > 0 &&
          parsed > maxFacilityCapacity * 2 &&
          parsed > 1000
        ) {
          continue;
        }
        return parsed;
      }
    }
  }
  return null;
}

/**
 * Deterministically parses official CDSS FacilityDetail JSON into structured clinical clearances.
 * Never invents values; preserves verbatim official CDSS text alongside structured flags.
 */
export function parseCdssFacilityDetailClinical(
  payload: Record<string, unknown>,
  facilityCapacity?: number | null,
): ParsedClinicalClearances {
  const detail = (
    payload["FacilityDetail"] && typeof payload["FacilityDetail"] === "object"
      ? payload["FacilityDetail"]
      : payload
  ) as Record<string, unknown>;

  const clientServedCodes: string[] = [];
  for (let i = 1; i <= 6; i++) {
    const val = cleanNullable(detail[`CLIENTSERVED${i}`]);
    if (val) clientServedCodes.push(val);
  }

  const combinedComments = mergeCdssComments(detail["COMMENTS"], detail["COMMENTS2"]);
  const upperComments = (combinedComments ?? "").toUpperCase();

  const detailCap = parseNumberToken(String(detail["CAPACITY"] ?? ""));
  const effectiveCap = facilityCapacity ?? detailCap;

  // 1. Delayed Egress / Secured Perimeter
  const delayedEgressDenied = /\b(NO|NOT\s+APPROVED\s+FOR)\s+(DELAYED\s+EGRESS|LOCKED\s+PERIMETER|SECURED\s+PERIMETER)\b/i.test(
    upperComments,
  );
  const delayedEgressApproved =
    !delayedEgressDenied &&
    /\b(DELAYED\s+EGRESS|LOCKED\s+PERIMETER|SECURED\s+PERIMETER)\b/i.test(upperComments);

  // 2. Dementia Care Cleared (official code 983 or explicit clearance comment)
  const hasCode983 = clientServedCodes.some(
    (c) => c.startsWith("983") || /\bDEMENTIA\b/i.test(c),
  );
  const dementiaDenied = /\b(NO|NOT\s+APPROVED\s+FOR)\s+(DEMENTIA|MEMORY\s+CARE)\b/i.test(
    upperComments,
  );
  const dementiaMentioned =
    !dementiaDenied &&
    (/\b(DEMENTIA|MEMORY\s+CARE)\b/i.test(upperComments) || delayedEgressApproved);
  const dementiaCareCleared = hasCode983 || dementiaMentioned;

  // 3. Hospice Waiver
  const hospiceDenied = /\b(NO\s+HOSPICE|HOSPICE\s+WAIVER\s+(DENIED|REVOKED|NOT\s+APPROVED))\b/i.test(
    upperComments,
  );
  const hospiceWaiverApproved = !hospiceDenied && /\bHOSPICE\b/i.test(upperComments);
  let hospiceWaiverCapacity: number | null = null;
  if (hospiceWaiverApproved) {
    hospiceWaiverCapacity = extractCapacityNear(
      upperComments,
      [
        /\bHOSPICE(?:\s+CARE)?(?:\s+WAIVER)?(?:\s+APPROVED|\s+GRANTED)?(?:\s+FOR|\s+OF|\s+UP\s+TO|:)?\s+(?:[A-Z]+\s*)?\(?(\d{1,4})\)?/,
        /\bHOSPICE(?:\s+CARE)?(?:\s+WAIVER)?(?:\s+APPROVED|\s+GRANTED)?(?:\s+FOR|\s+OF|\s+UP\s+TO|:)?\s+(ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|TWELVE|FIFTEEN|TWENTY)\b/,
        /\b(\d{1,4})\s+HOSPICE\b/,
      ],
      effectiveCap,
    );
    if (hospiceWaiverCapacity === null && /\bHOSPICE\b.*\bALL\b/i.test(upperComments) && effectiveCap) {
      hospiceWaiverCapacity = effectiveCap;
    }
  }

  // 4. Non-Ambulatory Capacity
  let nonAmbulatoryCapacity: number | null = null;
  if (/\b(AMBULATORY\s+ONLY|NO\s+NON[-\s]?AMBULATORY)\b/i.test(upperComments)) {
    nonAmbulatoryCapacity = 0;
  } else if (/\bNON[-\s]?AMB(?:ULATORY)?\b/i.test(upperComments)) {
    nonAmbulatoryCapacity = extractCapacityNear(
      upperComments,
      [
        /(?:APPROVED\s+FOR|OF\s+WHICH|UP\s+TO|MAX(?:IMUM)?|ALLOW(?:ED)?(?:\s+FOR)?|ALL)?\s*(?:[A-Z]+\s*)?\(?(\d{1,4})\)?\s*(?:MAY\s+BE\s+|RESIDENTS?\s+)?NON[-\s]?AMB(?:ULATORY)?\b/,
        /\b(ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|TWELVE|FIFTEEN|TWENTY)\s*(?:MAY\s+BE\s+)?NON[-\s]?AMB(?:ULATORY)?\b/,
        /\bNON[-\s]?AMB(?:ULATORY)?(?:\s+CAPACITY|\s+APPROVED|\s+FOR|\s+UP\s+TO|:)?\s+(?:[A-Z]+\s*)?\(?(\d{1,4})\)?/,
      ],
      effectiveCap,
    );
  }

  // 5. Bedridden Capacity
  let bedriddenCapacity: number | null = null;
  if (/\b(NO\s+BEDRIDDEN|NOT\s+APPROVED\s+FOR\s+BEDRIDDEN)\b/i.test(upperComments)) {
    bedriddenCapacity = 0;
  } else if (/\bBEDRIDDEN\b/i.test(upperComments)) {
    bedriddenCapacity = extractCapacityNear(
      upperComments,
      [
        /(?:OF\s+WHICH|OF\s+WHOM|UP\s+TO|MAX(?:IMUM)?|APPROVED\s+FOR)?\s*(?:[A-Z]+\s*)?\(?(\d{1,4})\)?\s*(?:OF\s+WHOM\s+)?(?:MAY\s+BE\s+|RESIDENTS?\s+)?BEDRIDDEN\b/,
        /\b(ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|TWELVE|FIFTEEN|TWENTY)\s*(?:OF\s+WHOM\s+)?(?:MAY\s+BE\s+)?BEDRIDDEN\b/,
        /\bBEDRIDDEN(?:\s+CAPACITY|\s+APPROVED|\s+FOR|\s+UP\s+TO|:)?\s+(?:[A-Z]+\s*)?\(?(\d{1,4})\)?/,
      ],
      effectiveCap,
    );
  }

  const districtOfficeName = cleanNullable(detail["DISTRICTOFFICE"]);
  const districtOfficePhone = cleanNullable(detail["DOTELEPHONE"]);

  const clinicalSourceHash = sha256Hex(
    JSON.stringify([
      clientServedCodes,
      combinedComments,
      dementiaCareCleared,
      delayedEgressApproved,
      hospiceWaiverApproved,
      hospiceWaiverCapacity,
      nonAmbulatoryCapacity,
      bedriddenCapacity,
    ]),
  );

  return {
    dementiaCareCleared,
    delayedEgressApproved,
    hospiceWaiverApproved,
    hospiceWaiverCapacity,
    nonAmbulatoryCapacity,
    bedriddenCapacity,
    clientServedCodes,
    cdssClearanceComments: combinedComments,
    districtOfficeName,
    districtOfficePhone,
    clinicalSourceHash,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 3-Layer Freshness Sync for Official CDSS Clinical Clearances:
 * 1) Event-driven: immediately refreshes facilities with recent status/capacity/visit/added events.
 * 2) Rolling stale-TTL queue: refreshes bounded batch of oldest-verified Licensed facilities
 *    (optionally scoped to priority counties like SACRAMENTO,PLACER).
 * 3) Hash-diffing: records `clinical_clearance_changed` in `facility_change_events` on real changes.
 */
export async function syncCdssClinicalClearances(
  db: DbClient,
  config: PipelineConfig,
  options: {
    counties?: string[] | "ALL";
    limit?: number;
    concurrency?: number;
    delayMs?: number;
    eventDrivenOnly?: boolean;
  } = {},
): Promise<ClinicalSyncSummary> {
  const limit = Math.min(Math.max(options.limit ?? config.CLINICAL_SYNC_BATCH_LIMIT, 1), 2500);
  const concurrency = Math.min(Math.max(options.concurrency ?? 3, 1), 5);
  const delayMs = Math.max(options.delayMs ?? 150, 50);
  const countyList =
    options.counties && options.counties !== "ALL" && options.counties.length > 0
      ? options.counties.map((c) => c.trim().toUpperCase())
      : null;

  const [runRow] = await db
    .insert(syncRuns)
    .values({
      jobType: "cdss_clinical",
      status: "running",
      sourceUrl: config.CDSS_DETAIL_API_BASE_URL,
      metadata: {
        counties: countyList ?? "ALL",
        limit,
        concurrency,
      },
    })
    .returning({ id: syncRuns.id });

  const syncRunId = runRow!.id;

  try {
    // 1. Event-driven candidates: changed in last 48h and not re-verified since the event
    const eventConds = [
      eq(facilities.licenseStatus, "Licensed"),
      inArray(facilityChangeEvents.eventType, [
        "facility_added",
        "status_changed",
        "capacity_changed",
        "last_visit_changed",
      ]),
      sql`${facilityChangeEvents.detectedAt} >= NOW() - INTERVAL '48 hours'`,
      sql`(${facilities.clinicalVerifiedAt} IS NULL OR ${facilities.clinicalVerifiedAt} < ${facilityChangeEvents.detectedAt})`,
    ];
    if (countyList) {
      eventConds.push(inArray(facilities.county, countyList));
    }

    const eventCandidates = await db
      .selectDistinct({
        cdssFacilityNumber: facilities.cdssFacilityNumber,
        capacity: facilities.capacity,
        clinicalSourceHash: facilities.clinicalSourceHash,
      })
      .from(facilityChangeEvents)
      .innerJoin(
        facilities,
        eq(facilityChangeEvents.cdssFacilityNumber, facilities.cdssFacilityNumber),
      )
      .where(and(...eventConds))
      .limit(limit);

    const selectedMap = new Map<
      string,
      { cdssFacilityNumber: string; capacity: number | null; clinicalSourceHash: string | null; reason: "event" | "rolling" }
    >();
    for (const r of eventCandidates) {
      selectedMap.set(r.cdssFacilityNumber, { ...r, reason: "event" });
    }
    const eventDrivenCount = selectedMap.size;

    // 2. Rolling stale-TTL queue: oldest-verified Licensed facilities up to remaining budget
    const remaining = limit - selectedMap.size;
    let rollingQueueCount = 0;
    if (remaining > 0 && !options.eventDrivenOnly) {
      const rollingConds = [eq(facilities.licenseStatus, "Licensed")];
      if (countyList) {
        rollingConds.push(inArray(facilities.county, countyList));
      }
      const rollingRows = await db
        .select({
          cdssFacilityNumber: facilities.cdssFacilityNumber,
          capacity: facilities.capacity,
          clinicalSourceHash: facilities.clinicalSourceHash,
        })
        .from(facilities)
        .where(and(...rollingConds))
        .orderBy(sql`${facilities.clinicalVerifiedAt} ASC NULLS FIRST`, asc(facilities.cdssFacilityNumber))
        .limit(remaining + selectedMap.size);

      for (const r of rollingRows) {
        if (selectedMap.size >= limit) break;
        if (!selectedMap.has(r.cdssFacilityNumber)) {
          selectedMap.set(r.cdssFacilityNumber, { ...r, reason: "rolling" });
          rollingQueueCount += 1;
        }
      }
    }

    const targets = [...selectedMap.values()];
    const baseUrl = config.CDSS_DETAIL_API_BASE_URL.replace(/\/+$/, "");

    let succeeded = 0;
    let failed = 0;
    let changed = 0;
    let unchanged = 0;
    let dementiaClearedCount = 0;
    let hospiceWaiverCount = 0;
    let nonAmbulatoryCount = 0;
    let consecutiveFailures = 0;
    let aborted = false;

    for (let i = 0; i < targets.length; i += concurrency) {
      if (aborted) break;
      const batch = targets.slice(i, i + concurrency);
      const batchResults = await Promise.all(
        batch.map(async (target) => {
          const url = `${baseUrl}/${target.cdssFacilityNumber}`;
          try {
            const { text } = await fetchTrustedText({
              url,
              allowedHosts: CDSS_DETAIL_ALLOWED_HOSTS,
              accept: "application/json",
              timeoutMs: 15_000,
              maxBytes: 2 * 1024 * 1024,
            });
            const json = JSON.parse(text) as Record<string, unknown>;
            if (!json || typeof json !== "object" || !json["FacilityDetail"]) {
              return { target, ok: false as const, error: "Missing FacilityDetail object" };
            }
            const parsed = parseCdssFacilityDetailClinical(json, target.capacity);
            return { target, ok: true as const, parsed };
          } catch (err) {
            return {
              target,
              ok: false as const,
              error: err instanceof Error ? err.message : String(err),
            };
          }
        }),
      );

      const now = new Date();
      for (const res of batchResults) {
        if (!res.ok) {
          failed += 1;
          consecutiveFailures += 1;
          if (consecutiveFailures >= 12) {
            aborted = true;
            break;
          }
          continue;
        }

        consecutiveFailures = 0;
        succeeded += 1;
        const p = res.parsed;
        if (p.dementiaCareCleared) dementiaClearedCount += 1;
        if (p.hospiceWaiverApproved) hospiceWaiverCount += 1;
        if (p.nonAmbulatoryCapacity !== null && p.nonAmbulatoryCapacity > 0) nonAmbulatoryCount += 1;

        const prevHash = res.target.clinicalSourceHash;
        const isFirstVerification = prevHash === null;
        const hashChanged = !isFirstVerification && prevHash !== p.clinicalSourceHash;

        if (!isFirstVerification && !hashChanged) {
          unchanged += 1;
          await db
            .update(facilities)
            .set({ clinicalVerifiedAt: now })
            .where(eq(facilities.cdssFacilityNumber, res.target.cdssFacilityNumber));
          continue;
        }

        changed += 1;
        await db
          .update(facilities)
          .set({
            dementiaCareCleared: p.dementiaCareCleared,
            delayedEgressApproved: p.delayedEgressApproved,
            hospiceWaiverApproved: p.hospiceWaiverApproved,
            hospiceWaiverCapacity: p.hospiceWaiverCapacity,
            nonAmbulatoryCapacity: p.nonAmbulatoryCapacity,
            bedriddenCapacity: p.bedriddenCapacity,
            cdssClientServedCodes: p.clientServedCodes,
            cdssClearanceComments: p.cdssClearanceComments,
            districtOfficeName: p.districtOfficeName,
            districtOfficePhone: p.districtOfficePhone,
            clinicalSourceHash: p.clinicalSourceHash,
            clinicalVerifiedAt: now,
          })
          .where(eq(facilities.cdssFacilityNumber, res.target.cdssFacilityNumber));

        if (hashChanged) {
          await db.insert(facilityChangeEvents).values({
            syncRunId,
            cdssFacilityNumber: res.target.cdssFacilityNumber,
            eventType: "clinical_clearance_changed",
            fieldName: "cdss_clearance_comments",
            oldValue: prevHash,
            newValue: p.cdssClearanceComments ?? p.clinicalSourceHash,
          });
        }
      }

      if (i + concurrency < targets.length && !aborted) {
        await sleep(delayMs);
      }
    }

    const status = aborted || (failed > 0 && succeeded === 0) ? "partial" : "succeeded";
    await db
      .update(syncRuns)
      .set({
        status,
        recordsRead: targets.length,
        recordsUpdated: changed,
        recordsUnchanged: unchanged,
        recordsFailed: failed,
        metadata: {
          counties: countyList ?? "ALL",
          succeeded,
          dementiaClearedCount,
          hospiceWaiverCount,
          nonAmbulatoryCount,
          eventDrivenCount,
          rollingQueueCount,
          aborted,
        },
        finishedAt: new Date(),
      })
      .where(eq(syncRuns.id, syncRunId));

    return {
      syncRunId,
      attempted: targets.length,
      succeeded,
      failed,
      changed,
      unchanged,
      dementiaClearedCount,
      hospiceWaiverCount,
      nonAmbulatoryCount,
      eventDrivenCount,
      rollingQueueCount,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db
      .update(syncRuns)
      .set({
        status: "failed",
        errorMessage: message,
        finishedAt: new Date(),
      })
      .where(eq(syncRuns.id, syncRunId));
    throw err;
  }
}
