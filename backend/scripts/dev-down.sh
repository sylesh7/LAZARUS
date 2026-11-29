#!/usr/bin/env bash
# Stop every backend service started by dev-up.sh.
set -uo pipefail
echo "▶ stopping…"
pkill -f 'run-hosts' 2>/dev/null
pkill -f '@lazarus/(api|content|watchtower|host)' 2>/dev/null
pkill -f 'pnpm (api|content|watchtower)' 2>/dev/null
sleep 3
left=$(pgrep -f '@lazarus/|run-hosts' | wc -l | tr -d ' ')
echo "  remaining lazarus processes: $left"
for p in 7200 7300 7101 7102 7103 7104 7105; do
  lsof -iTCP:"$p" -sTCP:LISTEN -P >/dev/null 2>&1 && echo "  ⚠ :$p still held"
done
echo "  done"
