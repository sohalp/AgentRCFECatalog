#!/usr/bin/env node
import {
  createDb,
  getCanonicalFacilityByNumber,
  getCatalogStats,
  searchFacilities,
} from "@rcfe/db";
import { normalizeFacilityNumber, type NormalizedLicenseStatus } from "@rcfe/shared";
import { syncCdssClinicalClearances } from "./cdss/clinical.js";
import { syncCdssData } from "./cdss/sync.js";
import { syncCensusCountyDemographics } from "./census/sync.js";
import { loadConfig, parseCountyFilter } from "./config.js";
import { syncDhcsAlwData } from "./dhcs/sync.js";
import { geocodePendingFacilities } from "./geocode/census.js";
import { syncHcaiHospitals } from "./hcai/sync.js";
import { runDailySync, runEnrichmentSync } from "./runner.js";

function parseArgs(argv: string[]): {
  command: string;
  positionals: string[];
  flags: Record<string, string | boolean>;
} {
  const [command = "help", ...rest] = argv;
  const positionals: string[] = [];
  const flags: Record<string, string | boolean> = {};

  for (let i = 0; i < rest.length; i++) {
    const token = rest[i]!;
    if (token.startsWith("--")) {
      const stripped = token.slice(2);
      const eqIdx = stripped.indexOf("=");
      if (eqIdx !== -1) {
        flags[stripped.slice(0, eqIdx)] = stripped.slice(eqIdx + 1);
      } else {
        const next = rest[i + 1];
        if (next && !next.startsWith("--")) {
          flags[stripped] = next;
          i++;
        } else {
          flags[stripped] = true;
        }
      }
    } else {
      positionals.push(token);
    }
  }

  return { command, positionals, flags };
}

function printHelp(): void {
  console.log(`
AgentRCFECatalog — Phase 1 Data Pipeline CLI ($0 Local-First)

Commands:
  sync [--skip-geocode] [--counties=SACRAMENTO,PLACER|ALL] [--no-cache] [--geocode-limit=N]
      Run full daily pipeline: CDSS CSV -> DHCS ALW -> US Census Batch Geocoder.

  sync-cdss [--no-cache]
      Sync only the California CDSS RCFE Transparency API CSV.

  sync-dhcs [--no-cache]
      Sync only the DHCS Assisted Living Waiver (ALW) roster and match to facilities.

  sync-enrich [--no-cache] [--if-due]
      Sync CA HCAI General Acute Care Hospitals and US Census CA county demographics.

  sync-hcai [--no-cache]
      Sync only the California HCAI General Acute Care Hospitals dataset.

  sync-census [--no-cache]
      Sync only US Census California county senior population & SAIPE median income.

  sync-clinical [--counties=SACRAMENTO,PLACER|ALL] [--limit=150] [--concurrency=3] [--delay-ms=150]
      Sync official CDSS clinical clearances (Dementia, Delayed Egress, Hospice, Non-Ambulatory, Bedridden).

  geocode [--counties=SACRAMENTO,PLACER|ALL] [--limit=N] [--retry-unmatched]
      Run free US Census Batch Geocoder on pending facility addresses.

  query [--lat=38.7907 --lng=-121.2358 --radius=10] [--county=PLACER] [--city=Rocklin]
        [--status=Licensed|ALL] [--max-capacity=6] [--min-capacity=1]
        [--alw-only] [--zero-type-a] [--limit=10]
      Query facilities via PostGIS and output canonical agent-ready JSON.

  inspect <cdss_facility_number>
      Output canonical agent-ready JSON for a single 9-digit CDSS Facility Number.

  status
      Show database facility counts and the 10 most recent sync_runs.
`);
}

function asString(val: string | boolean | undefined): string | undefined {
  return typeof val === "string" ? val : undefined;
}

function asNumber(val: string | boolean | undefined): number | undefined {
  if (typeof val !== "string") return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? n : undefined;
}

async function main(): Promise<void> {
  const { command, positionals, flags } = parseArgs(process.argv.slice(2));
  if (command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  const config = loadConfig();
  const conn = createDb(config.DATABASE_URL);

  try {
    switch (command) {
      case "sync": {
        const countiesRaw = asString(flags["counties"]);
        const report = await runDailySync(conn.db, config, {
          skipGeocode: Boolean(flags["skip-geocode"]),
          counties: countiesRaw ? parseCountyFilter(countiesRaw) : undefined,
          bypassCache: Boolean(flags["no-cache"]),
          geocodeLimit: asNumber(flags["geocode-limit"]),
        });
        console.log(JSON.stringify(report, null, 2));
        break;
      }

      case "sync-cdss": {
        const summary = await syncCdssData(conn.db, config, {
          bypassCache: Boolean(flags["no-cache"]),
        });
        console.log(JSON.stringify(summary, null, 2));
        break;
      }

      case "sync-dhcs": {
        const summary = await syncDhcsAlwData(conn.db, config, {
          bypassCache: Boolean(flags["no-cache"]),
        });
        console.log(JSON.stringify(summary, null, 2));
        break;
      }

      case "sync-enrich": {
        const summary = await runEnrichmentSync(conn.db, config, {
          bypassCache: Boolean(flags["no-cache"]),
          force: !Boolean(flags["if-due"]),
        });
        console.log(JSON.stringify(summary, null, 2));
        break;
      }

      case "sync-hcai": {
        const summary = await syncHcaiHospitals(conn.db, config, {
          bypassCache: Boolean(flags["no-cache"]),
        });
        console.log(JSON.stringify(summary, null, 2));
        break;
      }

      case "sync-census": {
        const summary = await syncCensusCountyDemographics(conn.db, config, {
          bypassCache: Boolean(flags["no-cache"]),
        });
        console.log(JSON.stringify(summary, null, 2));
        break;
      }

      case "sync-clinical": {
        const countiesRaw = asString(flags["counties"]);
        const summary = await syncCdssClinicalClearances(conn.db, config, {
          counties: countiesRaw ? parseCountyFilter(countiesRaw) : undefined,
          limit: asNumber(flags["limit"]),
          concurrency: asNumber(flags["concurrency"]),
          delayMs: asNumber(flags["delay-ms"]),
          eventDrivenOnly: Boolean(flags["event-driven-only"]),
        });
        console.log(JSON.stringify(summary, null, 2));
        break;
      }

      case "geocode": {
        const countiesRaw = asString(flags["counties"]);
        const summary = await geocodePendingFacilities(conn.db, config, {
          counties: countiesRaw ? parseCountyFilter(countiesRaw) : undefined,
          limit: asNumber(flags["limit"]),
          retryUnmatched: Boolean(flags["retry-unmatched"]),
        });
        console.log(JSON.stringify(summary, null, 2));
        break;
      }

      case "query": {
        const statusRaw = asString(flags["status"]) ?? "Licensed";
        const hits = await searchFacilities(conn.db, {
          lat: asNumber(flags["lat"]),
          lng: asNumber(flags["lng"]),
          radiusMiles: asNumber(flags["radius"]) ?? asNumber(flags["radius-miles"]),
          county: asString(flags["county"]),
          city: asString(flags["city"]),
          licenseStatus: statusRaw as NormalizedLicenseStatus | "ALL",
          maxCapacity: asNumber(flags["max-capacity"]),
          minCapacity: asNumber(flags["min-capacity"]),
          alwOnly: Boolean(flags["alw-only"]),
          zeroTypeA: Boolean(flags["zero-type-a"]),
          limit: asNumber(flags["limit"]) ?? 10,
        });
        console.log(JSON.stringify(hits, null, 2));
        break;
      }

      case "inspect": {
        const rawId = positionals[0];
        if (!rawId) {
          console.error("Usage: inspect <cdss_facility_number>");
          process.exitCode = 1;
          return;
        }
        const normalized = normalizeFacilityNumber(rawId);
        const facility = await getCanonicalFacilityByNumber(conn.db, normalized);
        if (!facility) {
          console.error(`Facility ${normalized} not found.`);
          process.exitCode = 1;
          return;
        }
        console.log(JSON.stringify(facility, null, 2));
        break;
      }

      case "status": {
        const stats = await getCatalogStats(conn.db);
        console.log(JSON.stringify(stats, null, 2));
        break;
      }

      default:
        console.error(`Unknown command: ${command}`);
        printHelp();
        process.exitCode = 1;
    }
  } finally {
    await conn.close();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack ?? err.message : err);
  process.exit(1);
});
