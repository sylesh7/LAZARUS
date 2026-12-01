#!/usr/bin/env bash
# Fill RUN.md's two placeholder sections with the REAL values from this machine.
#
#   pnpm run:fill
#
# Reads ~/.lazarus/keys.env and backend/.env, writes the values into
# ../RUN.md, then UNTRACKS RUN.md from git and gitignores it.
#
# The untracking is not optional. `git remote -v` here is
# https://github.com/sylesh7/LAZARUS - a public repo. A commit containing
# OPENAI_API_KEY is scraped and abused within minutes of a push, and git
# history keeps it even after a later "remove the key" commit. Testnet
# mnemonics are one thing; a billable API key is another.
#
# LZ_FUNDER_MNEMONIC, LZ_FUNDER_PRIVATE_KEY and LZ_FUNDER_RECOVERY_CODE are
# deliberately NOT copied: that is the master wallet behind the Shamir 3-of-5
# split, it funds nothing during the demo, and a recovery code has no business
# in a file that travels over chat. Add them by hand if you really want them.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO="$(cd .. && pwd)"
RUNMD="$REPO/RUN.md"
HOME_DIR="${LAZARUS_HOME:-$HOME/.lazarus}"

[ -f "$RUNMD" ] || { echo "no $RUNMD" >&2; exit 1; }
[ -f "$HOME_DIR/keys.env" ] || { echo "no $HOME_DIR/keys.env" >&2; exit 1; }
[ -f ".env" ] || { echo "no backend/.env" >&2; exit 1; }

python3 - "$RUNMD" "$HOME_DIR/keys.env" ".env" <<'PY'
import re, sys

runmd, keysf, envf = sys.argv[1], sys.argv[2], sys.argv[3]
keys = open(keysf).read()
env  = open(envf).read()

def grab(text, name):
    m = re.search(rf'^\s*{re.escape(name)}\s*=\s*(.*?)\s*$', text, re.M)
    return m.group(1) if m else None

ROLES = ["HOST_A","HOST_B","HOST_C","HOST_D","HOST_E",
         "OPERATOR","WATCHER","PROVIDER","OWNER","ATTACKER"]
out = []
for r in ROLES:
    v = grab(keys, f"LZ_{r}_MNEMONIC")
    if v is None:
        sys.exit(f"missing LZ_{r}_MNEMONIC in {keysf}")
    if not v.startswith('"'):
        v = f'"{v}"'
    out.append(f"LZ_{r}_MNEMONIC={v}")
keys_block = "\n".join(out)

WANT = ["LZ_ROLLUP_ID","LZ_ALLOW_DIE","LZ_GAS_POST","LZ_GAS_PRICE","LZ_LLM","LZ_MODEL",
        "LZ_PEER_TOKEN","OPENAI_API_KEY","OPENAI_BASE_URL","ANTHROPIC_API_KEY",
        "LZ_HB_MS","LZ_HOST_TICK_MS","LZ_FENCE_MARGIN","LZ_BATCH_GAP_MS",
        "LZ_OPERATOR_ROUND_MS","LZ_MIN_GAP_MS","LZ_KILL_COOLDOWN_S",
        "LZ_API_PORT","LZ_API_URL","LZ_CONTENT_PORT","LZ_CONTENT_URL",
        "LZ_ORIGIN","LZ_RP_ID","QORE_CHAIN_ID","QORE_REST","QORE_RPC",
        "QORE_EVM","QORE_EVM_CHAIN_ID"]
env_lines = [f"{k}={grab(env,k)}" for k in WANT if grab(env,k) not in (None,"")]
env_block = "\n".join(env_lines)

s = open(runmd).read()

# Replace whole sections, anchored on their headings, so this does not depend
# on the prose inside them.
sec_3d = f"""### 3d. `~/.lazarus/keys.env` — the keys

Create it with exactly this content:

```bash
cat > ~/.lazarus/keys.env <<'EOF'
{keys_block}
EOF
chmod 600 ~/.lazarus/keys.env
```

**The `chmod 600` is not optional.** The code refuses to read a key file other
users on the machine could read; you would get `keys.env must be mode 600`
instead of a working node.

These are bearer keys to funded Diana **testnet** accounts (WATCHER holds
~1,400 QOR). Testnet, so the blast radius is small — but don't forward them,
don't commit them, and delete this file when you're done.

"""

sec_4 = f"""## 4. Create `backend/.env`

```bash
cd lazarus/backend
cat > .env <<'EOF'
{env_block}
EOF
chmod 600 .env
```

`LZ_ALLOW_DIE=1` matters: **without it the kill/resurrect demo cannot run.**
`LZ_PEER_TOKEN` must be byte-identical on every host, or the hosts reject each
other's takeover requests and the resurrection never reaches quorum.

"""

def swap(text, start_pat, new, label):
    m = re.search(start_pat, text, re.M)
    if not m:
        sys.exit(f"could not find the {label} section in RUN.md")
    nxt = text.find("\n---", m.end())
    if nxt == -1:
        sys.exit(f"no section end after {label}")
    return text[:m.start()] + new + text[nxt+1:]

s = swap(s, r'^### 3d\. .*$', sec_3d, "3d keys")
s = swap(s, r'^## 4\. Create .*$', sec_4,  "4 env")

# Drop the now-pointless "ask Austin for these" table rows, if present.
s = re.sub(r'^\| `(LZ_PEER_TOKEN|OPENAI_API_KEY)` \|.*\n', '', s, flags=re.M)

open(runmd, "w").write(s)

n_mnem = len(re.findall(r'^LZ_[A-Z_]+_MNEMONIC=', s, re.M))
n_env  = len(re.findall(r'^(?:LZ_|QORE_|OPENAI_|ANTHROPIC_)[A-Z0-9_]*=', s, re.M))
print(f"  RUN.md filled: {n_mnem} mnemonics, {n_env} env lines")
if re.search(r'LZ_FUNDER', s):
    sys.exit("  ERROR: a funder key reached RUN.md - remove it")
if re.search(r'ASK AUSTIN|PASTE THE 10', s):
    print("  WARNING: a placeholder is still in RUN.md")
PY

chmod 600 "$RUNMD"

# Keep it out of the public repo.
cd "$REPO"
if git ls-files --error-unmatch RUN.md >/dev/null 2>&1; then
  git rm --cached RUN.md >/dev/null
  echo "  untracked RUN.md from git (it now holds secrets)"
fi
grep -qxF 'RUN.md' .gitignore 2>/dev/null || {
  printf '\n# Holds real keys after scripts/run-md-fill.sh - never commit.\nRUN.md\n' >> .gitignore
  echo "  added RUN.md to .gitignore"
}

echo
echo "  $RUNMD  (mode 600, untracked)"
echo "  Send it privately. It now contains every mnemonic and your OpenAI key."
echo "  Rotate OPENAI_API_KEY after the demo - that one is billable, not testnet."
echo
echo "  Check nothing is staged for the public remote:"
echo "    git status --short && git log --oneline -1"
