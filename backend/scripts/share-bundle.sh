#!/usr/bin/env bash
# Package the whole LAZARUS home directory for a second machine.
#
#   pnpm share:bundle          everything in ~/.lazarus
#   pnpm share:bundle --lean   the same, minus the dead one-off feed caches
#
# Why a script: a LAZARUS node's state is NOT in the repo. It lives in
# ~/.lazarus, it is gitignored on purpose, and it is what makes a checkout
# runnable - contract addresses, host registry, agent records, the evidence
# log, the warm caches, and the role keys.
#
# THE ARCHIVE CONTAINS keys.env: all ten role mnemonics, for accounts holding
# real Diana testnet balance (WATCHER alone is ~1,400 QOR). They are bearer
# keys - whoever reads the file controls the accounts. So it is written mode
# 600, and it should travel like a password: AirDrop, a USB stick, or a
# one-time link that expires. A chat app keeps the message in cloud backups on
# both phones, for years.
#
# tar is told to preserve permissions, and the receiving instructions re-apply
# 600 to keys.env, because readKeyFile() REFUSES to read a key file that any
# other user could read - which is a feature, and also the first thing that
# will stop the other machine if the mode is lost in transit.
set -uo pipefail

HOME_DIR="${LAZARUS_HOME:-$HOME/.lazarus}"
OUT="${LZ_SHARE_OUT:-$HOME/Desktop}"
STAMP="$(date +%Y%m%d-%H%M)"
LEAN=""
for a in "$@"; do [ "$a" = "--lean" ] && LEAN="yes"; done

die() { echo "  ERROR: $*" >&2; exit 1; }
[ -d "$HOME_DIR" ] || die "no $HOME_DIR - nothing to bundle"
[ -f "$HOME_DIR/keys.env" ] || echo "  WARNING: no keys.env in $HOME_DIR - the other machine cannot sign anything"

ARCHIVE="$OUT/lazarus-home-$STAMP.tar.gz"
mkdir -p "$OUT"

excludes=()
if [ -n "$LEAN" ]; then
  # Every service keeps its own feed cache under its own name, and a cache is
  # only useful to the service that will look for that name. The rest are from
  # one-off scripts and debugging runs - a few hundred MB of bytes the other
  # machine would never open. The ones worth sending are the API's, the five
  # hosts', content's and the watchtower's.
  echo "  --lean: keeping only the feed caches a running node will look for"
  while IFS= read -r f; do
    base="$(basename "$f")"
    case "$base" in
      lazarus-1-api.json|lazarus-1-content.json|lazarus-1-watchtower.json|lazarus-1-host-*.json) ;;
      *) excludes+=(--exclude="state/feed/$base") ;;
    esac
  done < <(find "$HOME_DIR/state/feed" -maxdepth 1 -name '*.json' 2>/dev/null)
  # Backups of the evidence log: the live one is in the archive already.
  excludes+=(--exclude='evidence.ndjson.bak-*')
fi

echo "  bundling $HOME_DIR ($(du -sh "$HOME_DIR" | cut -f1) on disk)…"
tar -czpf "$ARCHIVE" -C "$HOME_DIR" "${excludes[@]}" . || die "tar failed"
chmod 600 "$ARCHIVE"

echo "  archive  $ARCHIVE  ($(du -h "$ARCHIVE" | cut -f1) compressed)"

# Say plainly whether the keys made it in. A silently key-less archive looks
# fine here and fails on the far machine with a confusing error.
if tar -tzf "$ARCHIVE" | grep -q '^\./keys\.env$'; then
  echo "  contains keys.env - 10 role mnemonics. TREAT AS A PASSWORD."
else
  echo "  WARNING: keys.env is NOT in the archive"
fi

cat <<EOF

  SEND IT
    Not over a chat app if you can avoid it: it holds bearer keys to funded
    accounts and chat messages live in cloud backups on both phones.
    AirDrop, a USB stick, or an expiring one-time link.

  ON HIS MACHINE - run exactly this
    mkdir -p ~/.lazarus
    tar -xzpf $(basename "$ARCHIVE") -C ~/.lazarus
    chmod 600 ~/.lazarus/keys.env
    chmod 700 ~/.lazarus

  THEN CHECK IT LANDED
    cd <repo>/backend
    pnpm install
    pnpm env:check            # must end: nothing missing for phases 0-34
    npx tsx scripts/accounts.ts   # 10 roles with balances

  If env:check says "must be mode 600", the chmod above was skipped - the key
  file is deliberately refused when other users could read it.
EOF
