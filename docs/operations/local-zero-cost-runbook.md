---
type: howto
title: Local Zero-Cost Operations Runbook
description: Step-by-step instructions to operate, query, schedule, and troubleshoot AgentRCFECatalog locally on macOS at $0/month.
status: active
updated: 2026-12-07
tags:
  - operations
  - runbook
  - docker
  - launchd
  - github-actions
  - zero-cost
provenance:
  source: package.json, docker-compose.yml, scripts/install-launchd.sh, .github/workflows/daily-sync.yml
  verified_by: local-macos-verification
trust:
  level: authoritative
  stale_after: 2027-06-07
---

# Local Zero-Cost Operations Runbook

Every component of Phase 1 runs locally on macOS at **\$0** with no paid API keys.

## 1. Database & Environment Setup

```bash
cd /Users/luna/Dev/AgentRCFECatalog
cp .env.example .env
npm install
npm run db:up
npm run db:migrate
```

- Local PostGIS container: `agent-rcfe-postgis` (`postgis/postgis:16-3.4-alpine`) on `localhost:5432`.
- Local disk cache: gitignored `data/cache/` reuses downloaded CSVs for `CACHE_TTL_HOURS` (default `12h`). Pass `--no-cache` to force fresh live downloads.

## 2. CLI Reference

```bash
# Full daily sync (CDSS + DHCS ALW + Census Batch Geocoder)
npm run sync

# Force live downloads ignoring local cache
npm run sync -- --no-cache

# Geocode all pending California facilities statewide ($0 via US Census Batch Geocoder)
npm run geocode -- --counties=ALL

# Retry previously unmatched Census addresses
npm run geocode -- --counties=ALL --retry-unmatched

# PostGIS radius search (canonical agent JSON output)
npm run query -- --lat=38.7907 --lng=-121.2358 --radius=10 --max-capacity=6 --zero-type-a --limit=5

# Inspect a single facility by 9-digit CDSS Facility Number
npm run pipeline inspect 312700311

# View catalog totals and the 10 most recent sync_runs
npm run pipeline status
```

## 3. Free Daily Automated Scheduling

### Option A: Local macOS `launchd` (Recommended for \$0 Local-First)

```bash
bash scripts/install-launchd.sh
```

Installs `~/Library/LaunchAgents/com.agentrcfecatalog.daily-sync.plist`, running `scripts/run-daily-local.sh` daily at **06:00 local time** and writing logs to `logs/sync-YYYY-MM-DD.log`.

To uninstall later:
```bash
launchctl unload ~/Library/LaunchAgents/com.agentrcfecatalog.daily-sync.plist
rm ~/Library/LaunchAgents/com.agentrcfecatalog.daily-sync.plist
```

### Option B: GitHub Actions (Free Tier)

`.github/workflows/daily-sync.yml` runs daily at `13:00 UTC`. Set `DATABASE_URL` (e.g., Neon or Supabase free-tier PostGIS) and optional `ALERT_WEBHOOK_URL` (Slack or Discord incoming webhook) in GitHub Secrets.

## 4. Verification & Troubleshooting

```bash
npm run build && npm run typecheck && npm test
```

- **Schema Drift Failure:** If CDSS or DHCS renames a CSV column, the pipeline fails fast before mutating the database, logs `status = 'failed'` in `sync_runs`, and posts to `ALERT_WEBHOOK_URL` if configured.
- **Partial Geocode Failure:** If a Census Geocoder batch times out after retry, completed batches are kept, remaining facilities stay `geocode_status = 'pending'` for the next daily run, and `sync_runs.status` is marked `partial`.

## Related Documents

- [Ingestion Pipeline & Upstream Quirks](../data/ingestion-pipeline.md)
- [Database Schema](../data/database-schema.md)
- [Phased Execution Roadmap](../product/roadmap.md)
