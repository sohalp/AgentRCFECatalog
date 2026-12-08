#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_DIR"

mkdir -p "$REPO_DIR/logs"
LOG_FILE="$REPO_DIR/logs/sync-$(date +%Y-%m-%d).log"

echo "=== Starting daily RCFE sync at $(date -u +%Y-%m-%dT%H:%M:%SZ) ===" | tee -a "$LOG_FILE"

# Ensure local Docker PostGIS is running if using localhost
if grep -q "localhost" .env 2>/dev/null || [ ! -f .env ]; then
  docker compose up -d postgres >> "$LOG_FILE" 2>&1 || true
fi

npm run db:migrate >> "$LOG_FILE" 2>&1
npm run sync >> "$LOG_FILE" 2>&1

echo "=== Completed daily RCFE sync at $(date -u +%Y-%m-%dT%H:%M:%SZ) ===" | tee -a "$LOG_FILE"
