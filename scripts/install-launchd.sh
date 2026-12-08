#!/usr/bin/env bash
set -euo pipefail

# Installs a free local macOS launchd agent to run the daily RCFE sync at 6:00 AM local time.
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LABEL="com.agentrcfecatalog.daily-sync"
PLIST_PATH="$HOME/Library/LaunchAgents/$LABEL.plist"
NODE_BIN_DIR="$(dirname "$(command -v node)")"

mkdir -p "$HOME/Library/LaunchAgents" "$REPO_DIR/logs"
chmod +x "$REPO_DIR/scripts/run-daily-local.sh"

cat > "$PLIST_PATH" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>$REPO_DIR/scripts/run-daily-local.sh</string>
  </array>
  <key>WorkingDirectory</key>
  <string>$REPO_DIR</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>$NODE_BIN_DIR:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin</string>
  </dict>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>6</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>$REPO_DIR/logs/launchd-stdout.log</string>
  <key>StandardErrorPath</key>
  <string>$REPO_DIR/logs/launchd-stderr.log</string>
</dict>
</plist>
EOF

launchctl unload "$PLIST_PATH" 2>/dev/null || true
launchctl load "$PLIST_PATH"
echo "Installed and loaded $LABEL at $PLIST_PATH (runs daily at 06:00 local time)."
echo "To remove later: launchctl unload $PLIST_PATH && rm $PLIST_PATH"
