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

# One teardown path, not two. These lists drifted apart once already — dev-down
# had no `operator` in it — and a stale service surviving a restart is the
# hardest kind of bug to see, because the status table says everything is fine.
echo "==> stopping anything already running"
bash "$(dirname "$0")/dev-down.sh" 2>&1 | sed 's/^/  /'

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

# Binding :7300 is NOT the same as being fast. The first read of a cold feed
# rebuilds it from the chain, and the console's first page load used to collide
# with that warm-up — which is why :7300 answered in 4s and the browser still
# sat there for minutes. main.ts warms /v1/agents and /v1/batches in the
# background and logs "caches warm" once they are memoised, so wait for that
# here instead of making whoever runs this remember a second command.
echo "==> waiting for caches to warm"
i=0
warm=""
while [ "$i" -lt 240 ]; do
  if grep -q 'caches warm' "$LOGS/api.log" 2>/dev/null; then
    warm="yes"
    echo "    caches warm after ${i}s - the console is instant from here"
    break
  fi
  i=$((i + 1))
  sleep 1
done
if [ -z "$warm" ]; then
  echo "    WARNING: still cold after ${i}s - the first page load will be slow."
  echo "             a cold rebuild is minutes; check logs/api.log for 'feed ready'."
fi

echo ""
echo "==> status"
role_of() {
  case "$1" in
    7200) echo "content" ;;
    7300) echo "api" ;;
    7101) echo "HOST_A" ;;
    7102) echo "HOST_B" ;;
    7103) echo "HOST_C" ;;
    7104) echo "HOST_D" ;;
    7105) echo "HOST_E" ;;
  esac
}
broke=""
for p in 7200 7300 7101 7102 7103 7104 7105; do
  n="$(role_of "$p")"
  if lsof -iTCP:"$p" -sTCP:LISTEN -P >/dev/null 2>&1; then
    s="up"
  else
    s="DOWN"
    case "$n" in HOST_*) broke="$broke $n" ;; esac
  fi
  printf "    %-10s :%s  %s\n" "$n" "$p" "$s"
done
for svc in watchtower operator; do
  if pgrep -f "@lazarus/$svc" >/dev/null 2>&1; then
    w="up"
  else
    w="DOWN"
    broke="$broke $svc"
  fi
  printf "    %-10s %-6s %s\n" "$svc" "" "$w"
done

# A host that cannot pay its own gas exits 78 rather than pretend to hold a
# lease it cannot renew. That is the right behaviour, but the reason is buried
# in a log, so say it here along with the command that fixes it.
if [ -n "$broke" ]; then
  echo ""
  echo "    DID NOT START:$broke"
  # A service that cannot pay its own gas exits 78 rather than pretend to work.
  # Each has its OWN floor (hosts 5 QOR, the operator 50), and the operator and
  # watchtower hold no port -- so the status line alone said "DOWN" with no
  # reason at all. Read the floor and the balance out of the log it happened in.
  for name in $broke; do
    # The log file, and the ROLE that `pnpm pay` understands. These are not the
    # same string: the service is `watchtower`, its funded role is `WATCHER`,
    # and `pnpm pay` rejects anything not in ROLES -- so printing the service
    # name would hand over a command that fails.
    case "$name" in
      HOST_*)     lf="$LOGS/hosts.log"; role="$name" ;;
      operator)   lf="$LOGS/operator.log"; role="OPERATOR" ;;
      watchtower) lf="$LOGS/watchtower.log"; role="WATCHER" ;;
      *)          lf="$LOGS/$name.log"; role="$name" ;;
    esac
    line="$(grep 'budget-floor' "$lf" 2>/dev/null | tail -1)"
    if [ -n "$line" ]; then
      bal="$(printf '%s' "$line" | sed -n 's/.*"balance":"\([0-9]*\)".*/\1/p')"
      flr="$(printf '%s' "$line" | sed -n 's/.*"floor":"\([0-9]*\)".*/\1/p')"
      # uqor has 6 decimals; show whole QOR so it reads like every other balance.
      printf "      %-10s below its budget floor: %s QOR of %s QOR needed\n" \
        "$name" "$((bal / 1000000))" "$((flr / 1000000))"
      # Clear the floor by 30 QOR, not by 1. Topping up to just above the
      # floor means exiting again a few minutes later, mid-demo: the operator
      # spends about 0.11 QOR per batch.
      need=$(( (flr - bal) / 1000000 + 30 ))
      echo "                 fix: pnpm pay WATCHER $role $need --send"
    else
      echo "      $name did not hit a funding floor - see $lf"
    fi
  done
  echo "    then re-run dev:up, or start just that one (e.g. pnpm operator)"
fi

echo ""
echo "    skipping agents: $LZ_SKIP_AGENTS"
echo "    logs:  pnpm dev:logs      stop:  pnpm dev:down"
echo "    frontend:  cd ../frontend && npm run dev   ->  http://localhost:5173"
