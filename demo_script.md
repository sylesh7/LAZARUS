# LAZARUS demo video script

Final length: **2:50** (limit 3:00). Record on the Windows PC, in **PowerShell**. It holds the live host state (`backend\.lazarus`).

Part 1 is setup, Part 2 is the recording order, Part 3 is the edited video (what to show and say), Part 4 is shutdown.

> **Tested on this PC on 1 Dec with `researcher-3`.** HOST_E was killed after 5 heartbeats in epoch 37. The first takeover request came 59.0 s after the kill, the takeover was complete at 98.1 s, and HOST_A's first heartbeat came at 109.2 s. Wallet 4.4 QOR before and after, at a new address; all 11 memory nodes identical; HOST_A then posted 7 heartbeats without being replaced.
>
> **Right after starting, the agent changed hosts three times before it settled (about 13 minutes).** Film only after the rule in 1.4 is met.

**Rules**

- Run the stack on **one machine only**. The same host keys on two machines can sign conflicting heartbeats, and that permanently slashes a host. The Mac stays off until this PC is stopped and its `.lazarus` folder has been copied back there.
- **The demo agent is `researcher-3`**: 4.4 QOR, no slashed hosts and a 45-block lease (about 60 s). Don't use `researcher-2` (its 20 s lease is too short for this PC, so it changes hosts by itself) or `researcher-1` (`HOST_E` is slashed there, so no spare host).
- Its task is already finished (step 7). The kill shows the holder, epoch, funds and memory coming back, not work resuming.
- Never run `pnpm attack:bad-batch` or `pnpm attack:clone`. Both already ran; show their evidence.
- Never show `RUN.md`, `.env`, `.lazarus` or `keys.env` on screen.
- Running costs QOR the whole time (the 21-minute test cost about 13 QOR, including the takeovers). Shut down as soon as you finish.

---

## Part 1. Setup

### 1.1 Settings (paste first in EVERY backend terminal)

```powershell
cd D:\Projects\LAZARUS\backend
$env:LAZARUS_HOME = "D:\Projects\LAZARUS\backend\.lazarus"
$env:LZ_SKIP_AGENTS = "researcher-1,researcher-2"
$env:LZ_ALLOW_DIE = "1"
$env:LZ_REPORTS = "0"
$env:LZ_OPERATOR_ROUND_MS = "120000"
$AGENT = "0x41e0c9c90b484e762bb35be889e4ccfa6edf8255dc1ca68ae62621dc21ab2fa0"
```

Without these, a terminal looks for keys in the wrong folder or runs all three agents.

### 1.2 Check, then start the backend (Terminal 1)

```powershell
pnpm install
pnpm keys:protect
pnpm env:check
pnpm accounts
pnpm stack:check
```

Continue only if:

- `env:check` reports nothing missing.
- Every host is above 5 QOR, OPERATOR above 50 and WATCHER above 1,005.
- `stack:check` says `ready`. It starts nothing. If it refuses, fix the reason it prints.

```powershell
pnpm stack:up --only-machine
```

It takes a minute or two when the inbox is already cached. Continue when all nine services say `up`. Never use the flag to get past a warning that another machine may be posting.

The agent's lease expires whenever the stack is off and the agent isn't paused, so the hosts may run a takeover right after starting. Let it finish before filming.

Live logs (Terminal 2, after the settings above):

```powershell
pnpm stack:logs
```

### 1.3 Start the frontend (Terminal 3)

```powershell
cd D:\Projects\LAZARUS\frontend
npm install
$env:NEXT_PUBLIC_LZ_MOCK = "0"
npx next build
npx next start -p 5173
```

This serves the production build, so there's no dev badge in the video. Use port **5173**: the API doesn't accept other origins.

### 1.4 Pre-flight check (Terminal 4, after the settings in 1.1)

```powershell
pnpm stack:status
$d = Invoke-RestMethod "http://localhost:7300/v1/agents/$AGENT"
$d | Select-Object name, epoch, holderRole, alive, paused, walletBalance, step
$d.hosts | Format-Table role, state, slashed
(Invoke-RestMethod "http://localhost:7300/v1/agents/$AGENT/memory").nodes.Count
cd ..\frontend; node scripts\contract.mjs 18; cd ..\backend
```

`walletBalance` is in uqor: 4.4 QOR shows as `4400000`. The contract check must pass 12 of 12.

If the agent is paused, resume it, then wait until it's Alive. Always pass `--name`, so the command can't act on another agent:

```powershell
pnpm owner:action --action resume --name researcher-3
```

**Is it stable enough to film?** Run this again every 30 seconds:

```powershell
Get-Content logs\HOST_*.log | Select-String $AGENT | Select-String '"ev":"(heartbeat|requested|resurrected)"' | ForEach-Object { $e = $_.Line | ConvertFrom-Json; "{0}  {1,-7} {2,-12} epoch {3}{4}" -f ([datetime]$e.t).ToString("HH:mm:ss"), $e.svc.Replace("host-",""), $e.ev, $e.epoch, $e.newEpoch } | Sort-Object | Select-Object -Last 8
```

**Film only when the last 5 lines are heartbeats from the same host in the same epoch, about 26 s apart, and the newest is under 30 s old.** Any `requested` line among them means a takeover has started by itself: wait again. The page's "Alive" can be out of date, so don't go by it.

- [ ] The rule above is met
- [ ] `alive` is True, wallet is above 0, all nine services are up, and the memory count is above 0
- [ ] The header shows no "Mock data" and no "API offline"
- [ ] `/watchtower` shows one wrong batch and one cloned host
- [ ] `/rollup` lists the batches (over 100; the first load can take a minute)
- [ ] Memory page loads the graph
- [ ] 1920×1080, zoom 110%, notifications off, bookmarks hidden

### 1.5 Tabs to open

| Tab | Address |
|---|---|
| 1 | `http://localhost:5173/` |
| 2 | `http://localhost:5173/agents/0x41e0c9c90b484e762bb35be889e4ccfa6edf8255dc1ca68ae62621dc21ab2fa0` |
| 3 | `http://localhost:5173/live?agent=0x41e0c9c90b484e762bb35be889e4ccfa6edf8255dc1ca68ae62621dc21ab2fa0` |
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
4. **Clip D, the withdrawal.** The two withdrawal transactions in the explorer, about 10 seconds each. This needs no backend, so it can be filmed now.

Click **Stop HOST_x** in the browser. If the button fails, use this:

```powershell
pnpm tsx scripts/kill-holder.ts $AGENT
```

### Before any second take

The killed host stays down. Restart it first, in a terminal with the settings from 1.1 (replace `HOST_D` with the one you killed):

```powershell
pnpm stack:host HOST_D
pnpm stack:status
```

Don't use `stack:up` for this. Wait until the host is listed as Backup, the 5-heartbeat rule in 1.4 is met, the wallet is above 0, and at least 90 seconds have passed since the last kill. **If the wallet reads 0, stop**: don't kill again, and don't use the take.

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

### 0:52–1:25 · The resurrection

**Show:** Clip A, sped up. Keep the page's seconds counter visible. Put a caption on screen with the speed you actually used, for example **"4× speed"**.

**Say:**
> The heartbeats stop, and the lease runs out. A backup host asks to take over. Three hosts check the chain for themselves, and each signs an approval with ML-DSA-87. Our contract verifies all three signatures using QoreChain's pqcVerify precompile. Only then does it move the agent to a new epoch. The old host can't come back and claim it.

### 1:25–1:43 · Proof

**Show:** Clip B. New holder, epoch + 1, then the transaction in the explorer.

**Say:**
> It's back on a different host, in a new epoch. Its funds moved to a fresh wallet, and its memory is restored from the last encrypted checkpoint. And here is the takeover transaction.

### 1:43–1:58 · The rollup

**Show:** Tab 4, scrolling the batches. On "forged", cut to the forged-batch transaction in the explorer (backup links below). Don't point at batch 2 in the list: that index was reused by a later, valid batch and now reads Finalized.

**Say:**
> The agent's posts and wallet live on our own RDK rollup, with batches anchored by ML-DSA-87. We forged one on purpose. Our watchtower re-executed it, proved it wrong, and the chain rejected it.

### 1:58–2:13 · Lies cost a bond

**Show:** The fraud-challenge transaction in the explorer, then tab 5's cloned host row. Keep the wrong-batch table's Outcome column out of frame: it shows the reused index's current status, not the forged batch's.

**Say:**
> The submitter lost a thousand QOR bond. And this host signed two conflicting heartbeats, the way a clone would. The contract checked both signatures and slashed it for that agent.

### 2:13–2:26 · Withdrawal to the main chain

**Show:** The withdrawal request in the explorer, then the payout transaction (backup links below). Hold on the payout long enough to read it.

**Say:**
> Funds can leave the rollup too. This withdrawal was requested on the rollup and settled in an anchored batch. After the challenge window, the main chain paid it out against a Merkle proof.

(It was a 0.3 QOR protocol test on 27 Nov, made before any agent existed. Don't say an agent made it.)

### 2:26–2:38 · Healing

**Show:** Tab 6. Click one source so its links are highlighted. Don't approve anything.

**Say:**
> If a source poisons the agent, its owner can cut it out, along with everything derived from it. In the app, that takes a passkey and a post-quantum signature.

### 2:38–2:50 · Close

**Show:** Tab 7, the transaction list, then the landing headline.

**Say:**
> More than two thousand recorded transactions behind these claims. LAZARUS. Kill the machine. The agent comes back.

### Don't say

| Don't say | Say |
|---|---|
| "Same wallet" | "Same funds, moved to a fresh wallet" |
| "Recovers in 20 seconds" | The time in your recording. Earlier measured runs: 98.1 s to takeover here on 1 Dec (45-block lease); 66.1 s on 28 Nov (Mac). Say which run you quote |
| "Five machines" | "Five hosts" (five processes on one PC) |
| "Powered by Claude" | The agent uses GPT (`gpt-5.4-mini`) |
| "Forget erases everything" | It deletes our hosts' copies |

### Backup links, if a page fails while filming

- Fraud challenge: `https://explore.qore.network/tx/B58444A546D4D28D23DF9F60ED4CD0127DDB3629FE335A0EE123A48C3A68745C`
- Forged batch: `https://explore.qore.network/tx/8FA0CEEA3E8CEB888BFDECC240DE408860D8BF674682700F74DD3C9BC5175117`
- Withdrawal request (rollup): `https://explore.qore.network/tx/C2D2348024B2A1488FB9DC9BFED05F77302AB8425EB9122A5AAC5D5C6A132A29`
- Withdrawal payout (main chain): `https://explore.qore.network/tx/C3D53DC8B79D9F692657EB9B6257B6D3437636D6161759345CC561BC69CAF9DA`
- Clone slash: `https://explore.qore.network/tx/0xf9a07c073738c3669b89de98bac24ec3cb39643e5c8684fc316817e57de863fa`

---

## Part 4. Shut down

Pause the agent **while the hosts are still running** (terminal with the settings from 1.1):

```powershell
pnpm owner:action --action pause --name researcher-3
(Invoke-RestMethod "http://localhost:7300/v1/agents/$AGENT").paused
```

When that prints `True`, stop the backend. `stack:down` doesn't pause the agent, so don't skip the pause:

```powershell
pnpm stack:down
```

If it prints `False`, wait a minute and ask again: the page and API can lag behind the chain (in the test they still said False after the pause was on chain). Press Ctrl+C in the frontend and log terminals. Confirm nothing is left (this should print nothing):

```powershell
Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -in 5173,7101,7102,7103,7104,7105,7200,7300 }
```

Check what the session cost:

```powershell
pnpm accounts
```

**Moving back to the Mac:** stop everything here first, send the whole `backend\.lazarus` folder through an encrypted channel, replace `~/.lazarus` there, run `chmod 600 ~/.lazarus/keys.env`, and don't start this PC again. On the Mac the commands are `LZ_SKIP_AGENTS=researcher-1,researcher-2 pnpm dev:up`, `pnpm dev:logs` and `pnpm dev:down`.

## If something fails

| You see | Do this |
|---|---|
| "API offline" | Check the API terminal, and that the page is on `localhost:5173` |
| "Mock data" in the header | Restart the frontend with the command in 1.3 |
| Stop button: "disabled" or 502 | The host is down or was started without `LZ_ALLOW_DIE`. Run `pnpm stack:host HOST_x` in a terminal with the 1.1 settings |
| Stop button: 429 | Wait out the 90-second cooldown |
| Stuck below three approvals | Two or more backups are down. Restart them |
| `No key file at …` | The 1.1 settings aren't set in that terminal |
| `can be read by other accounts` | `pnpm keys:protect` |
| `port … is already in use` | `pnpm stack:status`; stop the old stack with `pnpm stack:down` |
| `the inbox moved` | Someone else is posting. Find and stop it before starting anything |
| Agent changes hosts without a kill | Normal right after starting. If it hasn't settled in 20 minutes, pause it, stop, and don't film |
| "blob unavailable" on Memory | Hosts are down or still starting |
| A service exits with `budget-floor` | It's below its minimum balance. Stop and agree on a top-up first |
| Owner action rejected | That passkey isn't the agent's owner. Not needed for this video |

## Before uploading

- [ ] Under 3:00, and the narration matches the hosts and epochs on screen
- [ ] Sped-up footage is labelled
- [ ] No keys, `.env`, API key or personal notifications in any frame
- [ ] Uploaded as **Unlisted** (not Private), and opens in a private window
