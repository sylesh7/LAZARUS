# LAZARUS demo video script

Final length: **2:50** (limit 3:00). Record on Austin's Mac, where the stack already works.

Part 1 is setup, Part 2 is the recording order, Part 3 is the edited video (what to show and say), Part 4 is shutdown.

**Rules**

- Run the stack on **one machine only**. The same host keys on two machines can sign conflicting heartbeats, and that permanently slashes a host.
- **The demo agent is `researcher-2`**: 4.2 QOR, no slashed hosts, and a 15-block lease (about 20 s). Don't use `researcher-3` (its current wallet is empty) or `researcher-1` (`HOST_E` is slashed there, so no spare host).
- Its task is already finished (step 7). The kill shows the holder, epoch, funds and memory coming back, not work resuming.
- Never run `pnpm attack:bad-batch` or `pnpm attack:clone`. Both already ran; show their evidence.
- Never show `RUN.md`, `.env` or `keys.env` on screen.
- Running costs QOR the whole time (the demo profile was measured at about 47 QOR per hour). Shut down as soon as you finish.

---

## Part 1. Setup

### 1.1 Prepare (Terminal 1)

```bash
cd lazarus/backend
nvm use 22
pnpm install
pnpm env:check
pnpm accounts
```

Continue only if:

- `env:check` reports nothing missing.
- Every host is above 5 QOR, OPERATOR above 50 and WATCHER above 1,005. On 1 Dec they all were, so no top-up was needed.

The Watchtower and Evidence pages read a local file. If it doesn't exist, copy the one in the repo (`-n` never overwrites an existing file):

```bash
cp -n evidence/evidence.ndjson ~/.lazarus/evidence.ndjson
```

### 1.2 Start the backend

**On Austin's Mac**, in one terminal. It stops anything already running, starts all services and prints a status table:

```bash
LZ_SKIP_AGENTS=researcher-1,researcher-3 pnpm dev:up
```

Check that the last lines say `skipping agents: researcher-1,researcher-3`, and that all five hosts, `watchtower` and `operator` say `up`. Don't start until they do. If it prints a `pnpm pay` command, agree on it first: that command moves real testnet funds.

Watch the logs in a second terminal:

```bash
pnpm dev:logs
```

**Without `dev:up`**, use five terminals, each starting with `cd lazarus/backend`:

```bash
pnpm content
```
```bash
pnpm api
```
```bash
pnpm watchtower
```
```bash
pnpm operator
```
```bash
LZ_ALLOW_DIE=1 LZ_SKIP_AGENTS=researcher-1,researcher-3 pnpm hosts:local HOST_A HOST_B HOST_C HOST_D HOST_E
```

Name all five hosts. Without names, `hosts:local` starts only A, B and C.

### 1.2b Windows instead of the Mac (PowerShell)

Only if **everything is stopped on the Mac first** (pause the agent, then `pnpm dev:down`). The hosts' state isn't on chain, so the agent can't be restored without it: copy the Mac's whole `~/.lazarus` folder to `C:\Users\<you>\.lazarus`, after stopping. Don't start the Mac again until Windows is stopped and the folder is copied back.

```powershell
cd D:\Projects\LAZARUS\backend
pnpm install
pnpm keys:protect
pnpm env:check
pnpm accounts
$env:LZ_SKIP_AGENTS = "researcher-1,researcher-3"
pnpm stack:check
pnpm stack:up --only-machine
```

`stack:check` starts nothing. Continue only if it says `ready`. `stack:up` waits until every service answers; the first start can take 10 minutes. If it refuses, fix the reason it prints.

| Mac | Windows |
|---|---|
| `pnpm dev:logs` | `pnpm stack:logs` |
| restart a killed host | `pnpm stack:host HOST_D` (in the same terminal, so `LZ_SKIP_AGENTS` is set) |
| check what's up | `pnpm stack:status` |
| `pnpm dev:down` | `pnpm stack:down` (pause the agent first) |

Frontend: `$env:NEXT_PUBLIC_LZ_MOCK = "0"; npx next dev -p 5173`

### 1.3 Start the frontend (new terminal)

```bash
cd lazarus/frontend
npm install
NEXT_PUBLIC_LZ_MOCK=0 npx next dev -p 5173
```

Use port **5173**. The API's default CORS and passkey origin is `http://localhost:5173`.

### 1.4 Pre-flight check (new terminal)

```bash
cd lazarus/backend
export AGENT=0xa9edf3ca8e1841ad5dec4d69953bf89dec181f7a32f06dee30c542959d933038
curl -s localhost:7300/health
curl -s localhost:7300/v1/agents/$AGENT | python3 -m json.tool | head -40
for p in 7101 7102 7103 7104 7105; do lsof -nP -iTCP:$p -sTCP:LISTEN >/dev/null && echo "$p up" || echo "$p DOWN"; done
```

If the agent is paused, resume it. Always pass `--name`, so the command can't act on another agent:

```bash
pnpm owner:action --action resume --name researcher-2
```

- [ ] `alive` is true, and all five ports are up
- [ ] The header shows no "Mock data" and no "API offline"
- [ ] `/watchtower` shows one wrong batch and one cloned host
- [ ] `/rollup` lists the batches (over 100; the first load can take a minute)
- [ ] Memory page loads the graph
- [ ] 1920×1080, zoom 110%, notifications off, bookmarks hidden

### 1.5 Tabs to open

| Tab | Address |
|---|---|
| 1 | `http://localhost:5173/` |
| 2 | `http://localhost:5173/agents/0xa9edf3ca8e1841ad5dec4d69953bf89dec181f7a32f06dee30c542959d933038` |
| 3 | `http://localhost:5173/live?agent=0xa9edf3ca8e1841ad5dec4d69953bf89dec181f7a32f06dee30c542959d933038` |
| 4 | `http://localhost:5173/rollup` |
| 5 | `http://localhost:5173/watchtower` |
| 6 | Tab 2's address + `/memory` |
| 7 | `http://localhost:5173/evidence` |

Keep `?agent=` in tab 3, so the page can't switch to another agent.

---

## Part 2. Recording order

Film clips silently and add the voice afterwards.

1. **Clip A, the kill (film first).** Tab 3, one uncut take. Start 10 seconds before the click. Stop once the new holder is shown, the wallet reads the same amount as before, and the Memory page loads. Check the wallet before using the take. Allow 5 minutes.
2. **Clip B, proof.** Click the takeover transaction and let the explorer load. Show tab 2 with the new holder and epoch.
3. **Clip C, the pages.** Tabs 1, 4, 5, 6 and 7, about 25 seconds each, scrolling slowly.

Click **Stop HOST_x** in the browser. If the button fails, use this:

```bash
pnpm tsx scripts/kill-holder.ts 0xa9edf3ca8e1841ad5dec4d69953bf89dec181f7a32f06dee30c542959d933038
```

### Before any second take

The killed host stays down. Restart it first (replace `HOST_D` with the one you killed):

```bash
LZ_ALLOW_DIE=1 LZ_SKIP_AGENTS=researcher-1,researcher-3 pnpm hosts:local HOST_D
```

Don't run `pnpm dev:up` for this: it stops every service first. Wait until the host is listed as Backup, the agent is Alive, and at least 90 seconds have passed since the last kill.

---

## Part 3. The video

Say the host and epoch that are actually on screen; they change with every takeover. `[D]` and `[50]` below are placeholders.

### 0:00–0:15 · The problem

**Show:** Tab 1, the landing page. Hold the headline, then scroll slowly.

**Say:**
> AI agents now hold money and memory. But if the machine running one dies, the agent dies with it. LAZARUS brings it back, and proves every takeover on QoreChain.

### 0:15–0:35 · The agent is real

**Show:** Tab 2. Holder, epoch, lease lights, then the host lineup.

**Say:**
> This agent is live on the Diana testnet. Five hosts bonded against it, and one holds a lease, renewed by ML-DSA-87 signed heartbeats. Its wallet seed is split three of five, and each share is sealed with ML-KEM-1024.

### 0:35–0:52 · Kill it

**Show:** Tab 3. Point at the holder and epoch, then click **Stop HOST_[D]**.

**Say:**
> Right now it's on Host [D], epoch [50]. I'm going to kill that process. No clean shutdown, no handover.

### 0:52–1:30 · The resurrection

**Show:** Clip A, sped up. Keep the page's seconds counter visible. Put a caption on screen with the speed you actually used, for example **"4× speed"**.

**Say:**
> The heartbeats stop, and the lease runs out. A backup host asks to take over. Three hosts check the chain for themselves, and each signs an approval with ML-DSA-87. Our contract verifies all three signatures using QoreChain's pqcVerify precompile. Only then does it move the agent to a new epoch. The old host can't come back and claim it.

### 1:30–1:50 · Proof

**Show:** Clip B. New holder, epoch + 1, then the transaction in the explorer.

**Say:**
> It's back on a different host, in a new epoch. Its funds moved to a fresh wallet, and its memory is restored from the last encrypted checkpoint. And here is the takeover transaction.

### 1:50–2:08 · The rollup

**Show:** Tab 4, scrolling the batches. On "forged", cut to the forged-batch transaction in the explorer (backup links below). Don't point at batch 2 in the list: that index was reused by a later, valid batch and now reads Finalized.

**Say:**
> The agent's posts and wallet live on our own RDK rollup, with batches anchored by ML-DSA-87. We forged one on purpose. Our watchtower re-executed it, proved it wrong, and the chain rejected it.

### 2:08–2:23 · Lies cost a bond

**Show:** The fraud-challenge transaction in the explorer, then tab 5's cloned host row. Keep the wrong-batch table's Outcome column out of frame: it shows the reused index's current status, not the forged batch's.

**Say:**
> The submitter lost a thousand QOR bond. And this host signed two conflicting heartbeats, the way a clone would. The contract checked both signatures and slashed it for that agent.

### 2:23–2:38 · Healing

**Show:** Tab 6. Click one source so its links are highlighted. Don't approve anything.

**Say:**
> If a source poisons the agent, its owner can cut it out, along with everything derived from it. In the app, that takes a passkey and a post-quantum signature.

### 2:38–2:50 · Close

**Show:** Tab 7, the transaction list, then the landing headline.

**Say:**
> More than twelve hundred recorded transactions behind these claims. LAZARUS. Kill the machine. The agent comes back.

### Don't say

| Don't say | Say |
|---|---|
| "Same wallet" | "Same funds, moved to a fresh wallet" |
| "Recovers in 20 seconds" | The time in your recording. The earlier measured run (66.1 s to takeover, 99.5 s to resumed work) was a different run; say so if you quote it |
| "Five machines" | "Five hosts" (five processes on one Mac) |
| "Powered by Claude" | The agent uses GPT (`gpt-5.4-mini`) |
| "Forget erases everything" | It deletes our hosts' copies |

### Backup links, if a page fails while filming

- Fraud challenge: `https://explore.qore.network/tx/B58444A546D4D28D23DF9F60ED4CD0127DDB3629FE335A0EE123A48C3A68745C`
- Forged batch: `https://explore.qore.network/tx/8FA0CEEA3E8CEB888BFDECC240DE408860D8BF674682700F74DD3C9BC5175117`
- Clone slash: `https://explore.qore.network/tx/0xf9a07c073738c3669b89de98bac24ec3cb39643e5c8684fc316817e57de863fa`

---

## Part 4. Shut down

Pause the agent **while the hosts are still running**:

```bash
cd lazarus/backend
pnpm owner:action --action pause --name researcher-2
```

Check the page shows Paused, then stop everything. `dev:down` stops services but doesn't pause the agent, so don't skip the pause:

```bash
pnpm dev:down
```

Without `dev:down`, press Ctrl+C in every service terminal. Confirm nothing is left (this should print nothing):

```bash
for p in 7101 7102 7103 7104 7105 7200 7300; do lsof -nP -iTCP:$p -sTCP:LISTEN; done
```

## If something fails

| You see | Do this |
|---|---|
| "API offline" | Check the API terminal, and that the page is on `localhost:5173` |
| "Mock data" in the header | Restart the frontend with the command in 1.3 |
| Stop button: "disabled" or 502 | Host is down or started without `LZ_ALLOW_DIE=1`. Restart that host |
| Stop button: 429 | Wait out the 90-second cooldown |
| Stuck below three approvals | Two or more backups are down. Restart them |
| `still cold after 240s` | First page load will be slow. Open every tab once and wait before filming |
| A service exits with `budget-floor` | It's below its minimum balance. Stop and agree on a top-up first |
| Owner action rejected | That passkey isn't the agent's owner. Not needed for this video |

## Before uploading

- [ ] Under 3:00, and the narration matches the hosts and epochs on screen
- [ ] Sped-up footage is labelled
- [ ] No keys, `.env`, API key or personal notifications in any frame
- [ ] Uploaded as **Unlisted** (not Private), and opens in a private window
