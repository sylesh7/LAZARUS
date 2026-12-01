# LAZARUS — set up and run the demo

Everything you need is in this file. Two files to create by hand, two commands to start, then the demo.

**Time:** ~15 min setup, ~20 min to walk the demo.

---

## 0. What this is

LAZARUS resurrects AI agents on QoreChain Diana testnet. An agent is held by one host under a signed lease. If that host dies, three other hosts prove the takeover with ML-DSA-87 (post-quantum) signatures, and the agent comes back **on a different machine with the same funds and the same memory**.

There is **no database.** Every number the console shows is re-derived by replaying the rollup inbox from the chain. That's the point — and it's why the first start takes a moment.

---

## 1. Prerequisites

```bash
node --version    # need 22+ (package.json engines: >=22)
pnpm --version    # need 8+;  npm i -g pnpm
```

A browser with a platform authenticator — Touch ID, Windows Hello, or a phone passkey.

---

## 2. Get the code

```bash
git clone <repo-url> lazarus
cd lazarus
git log --oneline -1    # confirm you're on latest main
```

---

## 3. Create `~/.lazarus` — the state directory

**This is the part that isn't in the repo.** It's gitignored on purpose. Without it nothing runs.

```bash
mkdir -p ~/.lazarus/state/agents
chmod 700 ~/.lazarus
```

### 3a. `~/.lazarus/deployments.json`

The deployed contract and rollup. Copy exactly:

```json
{
  "control": {
    "address": "0x9dcb792febab3b8b03920c307db106fdf8bf9a94",
    "txHash": "0x61fd70304e06d050b6f1715869344fa5052624cd980beee7159df2c7c8595866",
    "block": "10869743"
  },
  "rollup": {
    "id": "lazarus-1",
    "createTx": "376F27BB274E0057798D73D1634488BA7A102CEF8DFAA22361534F8E665CFA2B",
    "bondTx": "6537CC891E942131005175A7AE89247F4E708BF7B7D7052A927DC188F02032FE"
  }
}
```

### 3b. `~/.lazarus/hosts.json`

The five host endpoints:

```json
{
  "HOST_A": { "url": "http://127.0.0.1:7101", "port": 7101 },
  "HOST_B": { "url": "http://127.0.0.1:7102", "port": 7102 },
  "HOST_C": { "url": "http://127.0.0.1:7103", "port": 7103 },
  "HOST_D": { "url": "http://127.0.0.1:7104", "port": 7104 },
  "HOST_E": { "url": "http://127.0.0.1:7105", "port": 7105 }
}
```

### 3c. `~/.lazarus/state/agents/agents.json`

The three agents already registered on chain:

```json
[
  {
    "agentId": "0x9da548302175cba1636b2b08c85e748afccaf71cd28bfca97337117ff7a5178e",
    "name": "researcher-1",
    "profile": "demo",
    "wallet": "0x5cb2170d263c1b1eba9f90eb54b0eb5388d7188dbe8db4c98a27af2c6a1d0ca6",
    "registerTx": "0xc367948780c22ed105f2ebaeeb5abffebcd8110c3e9da5070d03e0b48737de64",
    "createdAt": "2026-11-28T10:30:24.928Z"
  },
  {
    "agentId": "0xa9edf3ca8e1841ad5dec4d69953bf89dec181f7a32f06dee30c542959d933038",
    "name": "researcher-2",
    "profile": "demo",
    "wallet": "0x6be7d830c4739c8fbb0779134137c7b7ec899c5d81bf512370cbb3d22b749341",
    "registerTx": "0x4fd26193e160e77aa6a834bc627ddb37a093ca92be80a2f73b4cfe53c367d7dd",
    "createdAt": "2026-11-28T10:35:05.141Z"
  },
  {
    "agentId": "0x41e0c9c90b484e762bb35be889e4ccfa6edf8255dc1ca68ae62621dc21ab2fa0",
    "name": "researcher-3",
    "profile": "steady",
    "wallet": "0x8d39e4841dffe677324ca8989f8c4485626f236d4b840e540d90ae909dda3eeb",
    "registerTx": "0xd38bde0549add26cf1cad7620db4bc3dc2e742274f6918d10a7adfebfe1af78f",
    "createdAt": "2026-11-28T10:46:02.896Z"
  }
]
```

### 3d. `~/.lazarus/keys.env` — ⚠️ THE KEYS

```bash
# PASTE THE 10 LINES AUSTIN SENDS YOU, then:
chmod 600 ~/.lazarus/keys.env
```

The file is ten lines, each `LZ_<ROLE>_MNEMONIC="word word word …"`, for roles
`HOST_A HOST_B HOST_C HOST_D HOST_E OPERATOR WATCHER PROVIDER OWNER ATTACKER`.

**The `chmod 600` is not optional.** The code refuses to read a key file that other users on the machine could read, and you'll get `keys.env must be mode 600` instead of a working node.

These are **bearer keys to funded testnet accounts** — WATCHER alone holds ~1,400 QOR. Don't forward them, don't commit them, delete them when you're done.

---

## 4. Create `backend/.env`

```bash
cd lazarus/backend
cat > .env <<'EOF'
LZ_ROLLUP_ID=lazarus-1
LZ_ALLOW_DIE=1
LZ_GAS_POST=497296
LZ_LLM=openai
LZ_MODEL=gpt-5.4-mini

# Both of these come from Austin — same value on every host, or the hosts
# reject each other's takeover requests.
LZ_PEER_TOKEN=<<<ASK AUSTIN>>>
OPENAI_API_KEY=<<<ASK AUSTIN>>>
EOF
chmod 600 .env
```

`LZ_ALLOW_DIE=1` matters: **without it the kill/resurrect demo cannot run.**

---

## 5. Verify the setup

```bash
cd lazarus/backend
pnpm install
pnpm env:check
```

✅ Must end with `✅ nothing missing for phases 0–34.`
It masks secret values, so it's safe to screenshot if something's wrong.

```bash
npx tsx scripts/accounts.ts
```

✅ Ten roles, each with a balance. This proves the keys decode and the chain is reachable.

**Every HOST must be above 5.00 QOR. OPERATOR must be above 50.00.** Those are hard floors — a service below its floor exits rather than pretend it can pay for gas. If any are low:

```bash
pnpm pay WATCHER OPERATOR 80 --send
for r in HOST_A HOST_B HOST_C HOST_D HOST_E; do pnpm pay WATCHER $r 40 --send; done
```

WATCHER is the funding source — it holds ~1,400 QOR won from the fraud demo.

---

## 6. Start it — 2 terminals

### Terminal 1 — backend

```bash
cd lazarus/backend
LZ_SKIP_AGENTS=researcher-2,researcher-3 pnpm dev:up
```

One command starts all five services (content, api, watchtower, operator, 5 hosts). It blocks until the caches are warm, then prints a status table.

✅ All 7 ports `up`, then `caches warm after <60s`.

❌ `DID NOT START: <name>` → it prints the balance, the floor, and the exact `pnpm pay` command. Run it, then re-run `dev:up`.

❌ `still cold after 240s` → the first run has no cache and is replaying chain history. Wait it out once; every later start is seconds.

Sanity check:
```bash
curl -s -o /dev/null -w '%{time_total}s\n' localhost:7300/v1/agents
```
✅ Under 0.1 s.

### Terminal 2 — frontend

```bash
cd lazarus/frontend
npm install
npm run dev
```

→ **http://localhost:5173**

---

## ⚠️ One thing that will look like a bug and isn't

**Owner actions will be rejected on the three existing agents.**

The owner's ML-DSA-87 key is derived from your passkey:

```
your passkey → PRF → ML-DSA-87 keypair → ownerKeyHash
```

Your passkey differs from Austin's, so your `ownerKeyHash` differs from the one recorded on chain at each agent's genesis, and the API refuses the mismatch. That's the security property working — the owner is the key, not an account name.

- **Everything else works**, including the kill/resurrect centrepiece.
- **To test owner actions**, create your own agent at `/agents/new` with your passkey. You own that one, and all five actions work on it.

---

# THE DEMO

Agent: **researcher-1** — `0x9da548302175cb…`

Report any failure by its step number.

## 1 — Landing
`/` → renders, no overlapping text.

## 2 — Owner passkey
`/owner` → register → **Touch ID prompt** → approve.
✅ Shows an owner key hash.
Do this before step 7 — nothing there works without it.

> The WebAuthn challenge **is** the 32-byte action digest. You're not signing "a login", you're signing the exact action.

## 3 — The agent is real
`/agents` → 3 agents, epochs and balances non-zero. Click researcher-1.

Check **all** of these are filled in:
- holder (a HOST_x)
- epoch
- wallet balance (~4.3 QOR)
- 5 hosts, each with a state
- bond per host — reads like `1000`, **not** `1000000000000`
- leaseUntil

## 4 — Memory
`/agents/[id]/memory` → provenance DAG, nodes and edges.
`/agents/[id]/timeline` → event history in order.

## 5 — Live
`/live` → events within ~15 s (heartbeat every 8 s). Leave it 60 s; events keep arriving, page doesn't freeze.

## 6 — Rollup
`/rollup` → batches with index, txCount, submitted, finalized.
Find **batch 2** → state `rejected`. That's a real fraud proof already settled on chain.

## 7 — ★ THE RESURRECTION

This is the demo. Everything else is context.

1. Write down the current **holder** and **epoch**.
2. Open `/live` in a second tab.
3. Kill the holder — button on the agent page, or:
   ```bash
   pnpm tsx scripts/kill-holder.ts 0x9da548302175cba1636b2b08c85e748afccaf71cd28bfca97337117ff7a5178e
   ```
   The agentId is required — without it the script just prints its usage.
4. Watch `/live`:
   - heartbeats stop
   - lease expires
   - takeover requests from candidate hosts
   - **3 approvals** — each an ML-DSA-87 signature, verified on chain by `pqcVerify`
   - `recordTakeover`
   - epoch increments
5. Reload `/agents/[id]`:

| | Expect |
|---|---|
| holder | **a different host** |
| epoch | **+1** |
| wallet balance | **unchanged** |
| memory | **unchanged** |

Takes ~20–30 s on the `demo` profile (15-block lease).

❌ Stuck at 1–2 approvals after 2 minutes → report it. Quorum is the thing that must work.

## 8 — Owner actions
**Only on an agent you created.** On researcher-1 these are rejected — expected, see the warning above.

Each needs Touch ID:
1. **Pause** → spending stops, `/live` goes quiet
2. **Resume** → heartbeats return
3. **Rewind** → tainted memory nodes removed, no orphans left
4. **Forget** → pick a memory epoch, blob copies → 0, memEpoch increments
5. **Withdraw** → L2 balance drops, L1 balance rises

⚠️ **For Forget, look at the memory page first and pick a late epoch.** Choosing epoch 1 destroys nearly every live node.

Terminal equivalents if a button misbehaves:
```bash
pnpm owner:action --action pause
pnpm owner:action --action resume
pnpm owner:action --action rewind
pnpm owner:action --action forget --mem 14
pnpm owner:action --action withdraw
```
It's `owner:action` — plain `pnpm owner` is a built-in npm command and will confuse you.

## 9 — Voice
- "what is the status" → answers from facts
- "rewind the agent" → returns a **proposal** needing Touch ID

❌ If it executes anything directly, that's a security bug. Report it.

## 10 — Evidence
`/watchtower` → the rejected batch and the slashed host.
`/evidence` → the evidence pack.

> `/evidence` will be **empty on your machine** unless Austin also sends `~/.lazarus/evidence.ndjson` (~1 MB). It's the local append-only log; nothing else depends on it.

```bash
pnpm gate 29
```
✅ GREEN.

---

## ❌ Never run these

```bash
pnpm attack:bad-batch   # stakes and loses a 1,000 QOR bond
pnpm attack:clone       # permanently slashes a host
```

Both already ran. Their evidence is on chain and visible in steps 6 and 10. Re-running spends real balance for evidence you already have.

---

## Money — this burns QOR continuously

The `demo` profile heartbeats every 8 s: **~10 QOR per host per hour, ~50 QOR/hour across the fleet.**

Pause costs **zero** — no heartbeat, no lease, no gas:
```bash
pnpm owner:action --action pause
```

**Always run this when you stop:**
```bash
pnpm dev:down
```

It saves the cache (next start is seconds instead of minutes) and tells you if any service survived. Leaving it running unattended drains every host to zero — that has already happened once, overnight.

## Logs

```bash
pnpm dev:logs
```
All services, live. Good to have on screen during step 7.

---

## If it breaks

| Symptom | Cause |
|---|---|
| `keys.env must be mode 600` | run `chmod 600 ~/.lazarus/keys.env` |
| `LZ_<ROLE>_MNEMONIC missing` | that line didn't paste into keys.env |
| `No key file at …` | wrong path — it's `~/.lazarus/keys.env` |
| service `DID NOT START` | below its budget floor; the output prints the fix |
| `still cold after 240s` | no cache yet; one-time replay, wait it out |
| owner action rejected | expected — your passkey, not Austin's. Make your own agent |
| kill button does nothing | `LZ_ALLOW_DIE=1` missing from `backend/.env` |
| hosts reject each other | `LZ_PEER_TOKEN` differs; must be identical everywhere |
