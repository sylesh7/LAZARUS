#!/usr/bin/env bash
# Railway entrypoint. Runs the full stack in this one container.
#
# State (keys.env, deployments.json, hosts.json, state/) must already be on the volume at
# $LAZARUS_HOME. Until it is, the container waits instead of crash-looping, so it can be uploaded.
#
# ONLY ONE MACHINE MAY RUN THESE HOST KEYS. While this service is up, never run the stack anywhere else.
set -uo pipefail
cd /app
H="${LAZARUS_HOME:-/data/.lazarus}"
PORT_API="${LZ_API_PORT:-7300}"

while [ ! -f "$H/keys.env" ] || [ ! -d "$H/state" ]; do
  echo "[railway] waiting for state upload to $H (keys.env + state/)"
  sleep 30
done

chmod 700 "$H" && chmod 600 "$H/keys.env"

# A fresh container runs nothing yet, so any pid file or lock on the volume is left over from a
# previous container (or another machine) and is stale.
rm -f "$H/state/operator/operator.pid"
echo '{}' > "$H/state/stack.json"

stop() {
  echo "[railway] stopping the stack (services save their caches on SIGTERM)"
  pnpm stack:down
  exit 0
}
trap stop TERM INT

if ! pnpm stack:up --only-machine; then
  echo "[railway] stack:up refused or failed; waiting 5 min before exiting so Railway does not hammer the chain"
  sleep 300
  exit 1
fi

# Stream every service log to Railway, and exit when the api dies so Railway restarts the container.
pnpm stack:logs &
healthy() { node -e "fetch('http://127.0.0.1:${PORT_API}/health',{signal:AbortSignal.timeout(10000)}).then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"; }
fails=0
while :; do
  sleep 60 & wait $!
  if healthy; then fails=0; else fails=$((fails + 1)); fi
  if [ "$fails" -ge 3 ]; then
    echo "[railway] api stopped answering; stopping the stack"
    pnpm stack:down
    exit 1
  fi
done
