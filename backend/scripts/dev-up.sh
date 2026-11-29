#!/usr/bin/env bash
# Start every backend service at once, in the background, with logs.
#
#   pnpm dev:up      start all four
#   pnpm dev:down    stop them
#   pnpm dev:logs    tail everything
#
# Why a script and not `a && b && c`: && runs them SEQUENTIALLY and each one
# blocks for ever, so only the first would ever start.
set -uo pipefail
cd "$(dirname "$0")/.."
LOGS="$(pwd)/logs"
mkdir -p "$LOGS"

# Only the agent the live demo uses. Without this all three agents run and the
# gas burn roughly triples for no demo benefit.
export LZ_SKIP_AGENTS="${LZ_SKIP_AGENTS:-researcher-1,researcher-2}"

echo "==> stopping anything already running"
pkill -f 'run-hosts' 2>/dev/null
pkill -f '@lazarus/(api|content|watchtower|host|operator)' 2>/dev/null
pkill -f 'pnpm (api|content|watchtower|operator)' 2>/dev/null
sleep 4

start() {
  name="$1"
  shift
  nohup "$@" > "$LOGS/$name.log" 2>&1 &
  echo "    $name started (pid $!) -> logs/$name.log"
}

echo "==> starting services"
start content    pnpm content
start api        pnpm api
start watchtower pnpm watchtower
# The rollup itself is on-chain (lazarus-1 on Diana). The operator is what
# batches the agent's L2 activity INTO it, so without this the rollup page
# shows the existing batches but never gains a new one.
start operator   pnpm operator
start hosts      pnpm hosts:local HOST_A HOST_B HOST_C HOST_D HOST_E

# The API rebuilds its inbox feed before binding, so wait rather than let the
# console fail its first fetch. Content binds immediately (D30).
wait_for() {
  name="$1"
  url="$2"
  max="$3"
  echo "==> waiting for $name"
  i=0
  while [ "$i" -lt "$max" ]; do
    if curl -fsS --max-time 3 "$url" >/dev/null 2>&1; then
      echo "    $name up after ${i}s"
      return 0
    fi
    i=$((i + 1))
    sleep 1
  done
  echo "    WARNING: $name not answering after ${max}s - check logs/"
  return 1
}

wait_for "content :7200" "http://127.0.0.1:7200/catalog"   45
wait_for "api :7300"     "http://127.0.0.1:7300/v1/config" 150

echo ""
echo "==> status"
for p in 7200 7300 7101 7102 7103 7104 7105; do
  if lsof -iTCP:"$p" -sTCP:LISTEN -P >/dev/null 2>&1; then s="up"; else s="DOWN"; fi
  case "$p" in
    7200) n="content" ;;
    7300) n="api" ;;
    *)    n="host" ;;
  esac
  printf "    %-10s :%s  %s\n" "$n" "$p" "$s"
done
for svc in watchtower operator; do
  if pgrep -f "@lazarus/$svc" >/dev/null 2>&1; then w="up"; else w="DOWN"; fi
  printf "    %-10s %-6s %s\n" "$svc" "" "$w"
done

echo ""
echo "    skipping agents: $LZ_SKIP_AGENTS"
echo "    logs:  pnpm dev:logs      stop:  pnpm dev:down"
echo "    frontend:  cd ../frontend && npm run dev   ->  http://localhost:5173"
