import { createDb } from "@rcfe/db";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  collectBootstrapIndexNowUrls,
  collectChangedIndexNowUrls,
  submitIndexNowUrls,
} from "./indexnow.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../..");
dotenv.config({ path: path.join(REPO_ROOT, ".env") });
dotenv.config();

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const isBootstrap = args.has("--bootstrap");
  const isAll = args.has("--all");
  const isDryRun = args.has("--dry-run");

  const sinceArg = process.argv.find((a) => a.startsWith("--changed-since-hours="));
  const sinceHours = sinceArg ? Number(sinceArg.split("=")[1]) : 26;

  const limitArg = process.argv.find((a) => a.startsWith("--facility-limit="));
  const facilityLimit = limitArg ? Number(limitArg.split("=")[1]) : 500;

  const baseUrl = process.env.PUBLIC_BASE_URL ?? "https://californiaresidentialcarefacility.com";
  const key = process.env.INDEXNOW_KEY?.trim();

  if (!key) {
    console.log(JSON.stringify({ skipped: true, reason: "INDEXNOW_KEY not configured" }));
    return;
  }

  const conn = createDb(process.env.DATABASE_URL);
  try {
    const urls = isBootstrap
      ? await collectBootstrapIndexNowUrls(conn.db, baseUrl, {
          facilityLimit: Number.isFinite(facilityLimit) ? facilityLimit : 500,
          allFacilities: isAll,
        })
      : await collectChangedIndexNowUrls(
          conn.db,
          baseUrl,
          Number.isFinite(sinceHours) ? sinceHours : 26,
        );

    if (urls.length === 0) {
      console.log(
        JSON.stringify({
          mode: isBootstrap ? "bootstrap" : "delta",
          submitted: 0,
          note: "No changed facility URLs in lookback window.",
        }),
      );
      return;
    }

    const result = await submitIndexNowUrls({
      baseUrl,
      key,
      urls,
      dryRun: isDryRun,
    });

    console.log(
      JSON.stringify(
        {
          mode: isBootstrap ? (isAll ? "bootstrap-all" : "bootstrap") : "delta",
          ...result,
        },
        null,
        2,
      ),
    );
  } finally {
    await conn.close();
  }
}

main().catch((err) => {
  console.error("IndexNow submission error:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
