#!/usr/bin/env bash
# Stop every backend service started by dev-up.sh.
#
# Two things this has to get right.
#
# 1. KILL THE OPERATOR. It was missing from the patterns here, so `dev:down`
#    reported success while the operator kept running — it holds no port, so it
#    looked dead in every status check — and kept submitting batches. That is
#    real money: roughly 0.11 QOR a batch out of OPERATOR's balance, which is
#    where a quiet overnight drain comes from.
#
# 2. TERM BEFORE KILL, AND WAIT. The API saves its inbox feed on SIGTERM, and
#    that feed is ~18MB written synchronously. Kill it faster than the write and
#    the next start rebuilds thousands of entries from the chain, which is
#    minutes of cold start. So: SIGTERM, wait, then force only what is left.
set -uo pipefail
cd "$(dirname "$0")/.."
BACKEND="$(pwd)"

# Own pid and the pnpm wrapper above it: never signal these, or the script dies
# partway through and leaves exactly the orphans it is here to prevent.
SELF="$$"
MINE="^(${SELF}|${PPID})$"

# Anything running out of this checkout that is a service, not this script.
survivors() {
  pgrep -f "$BACKEND" 2>/dev/null \
    | grep -vE "$MINE" \
    | while read -r p; do
        c="$(ps -o command= -p "$p" 2>/dev/null || true)"
        case "$c" in
          *dev-down*|*dev:down*) continue ;;
          *src/main.ts*|*run-hosts*|*@lazarus/*) echo "$p" ;;
        esac
      done
}

echo "▶ stopping…"

# The named services first, so each gets its own shutdown handler.
pkill -TERM -f 'run-hosts' 2>/dev/null
pkill -TERM -f '@lazarus/(api|content|watchtower|operator|host)' 2>/dev/null
pkill -TERM -f 'pnpm (api|content|watchtower|operator)' 2>/dev/null

# Then whatever is left in the tree — the orphaned children whose pnpm parent
# has already gone, which is the case the old pattern list missed entirely.
left="$(survivors || true)"
if [ -n "$left" ]; then
  # shellcheck disable=SC2086
  kill -TERM $left 2>/dev/null
fi

echo "  waiting for the API to save its feed cache…"
i=0
while [ "$i" -lt 12 ]; do
  [ -z "$(survivors || true)" ] && break
  i=$((i + 1))
  sleep 1
done

# Force only the genuinely stuck.
stuck="$(survivors || true)"
if [ -n "$stuck" ]; then
  echo "  forcing: $(echo "$stuck" | tr '\n' ' ')"
  # shellcheck disable=SC2086
  kill -KILL $stuck 2>/dev/null
  sleep 1
fi

echo ""
final="$(survivors || true)"
if [ -n "$final" ]; then
  echo "  ⚠ STILL RUNNING: $(echo "$final" | tr '\n' ' ')"
  echo "    inspect with: ps -o pid,command= -p $(echo "$final" | tr '\n' ',' | sed 's/,$//')"
else
  echo "  all lazarus processes stopped"
fi

held=""
for p in 7200 7300 7101 7102 7103 7104 7105; do
  lsof -iTCP:"$p" -sTCP:LISTEN -P >/dev/null 2>&1 && held="$held :$p"
done
if [ -n "$held" ]; then
  echo "  ⚠ ports still held:$held"
else
  echo "  all ports free"
fi

# Confirm the cache actually landed. Without this the next dev:up silently pays
# a multi-minute rebuild and nobody knows why the console is slow.
feed="$HOME/.lazarus/state/feed/lazarus-1-api.json"
if [ -f "$feed" ]; then
  age=$(( $(date +%s) - $(stat -f %m "$feed") ))
  echo "  feed cache saved ${age}s ago ($(du -h "$feed" | cut -f1)) - next start is seconds"
else
  echo "  ⚠ no api feed cache - next start rebuilds from the chain (minutes)"
fi
