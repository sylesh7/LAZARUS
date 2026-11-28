# LAZARUS — costs, measured

All figures from this build on QoreChain Diana, not from a planning spreadsheet. Gas price 0.15 uqor/gas (the floor is 0.1; the RDK team's worked flow used 0.15).

## Where the money went

| | QOR |
|---|---|
| Funded from the faucet across 10 roles | **13,390** |
| Rollup creation stake (`lazarus-1`) | 10,000 — of which **100 burned** at creation, 9,900 held in escrow |
| Operator submitter bond | 1,000 (returned on unbond) |
| Watcher challenge bond | 1,000 (held, must stay intact) |
| Attacker demo bond | 1,000 (staged; **lost on purpose** when the fraud demo runs — half burned, half to WATCHER) |
| Per-agent host bonds | 1 × 5 hosts × 3 agents = 15 (contract-held) |
| **Transaction fees, everything so far** | **≈ 275** across **1,024 transactions** |
| Held now across all roles | 2,368 |

## Per-operation, measured

| Operation | Gas | QOR | Notes |
|---|---|---|---|
| Inbox post (heartbeat, checkpoint, approval, shard deal…) | 700,000 | **≈ 0.105** | the calibrated limit from Phase 20; Cosmos charges the full limit |
| `recordTakeover` (EVM, 3-of-5 ML-DSA-87 verified by `pqcVerify`) | ~1.1 M | ≈ 0.17 | 50 of these on chain |
| `LazarusControl` deployment | 1,989,783 | ≈ 0.30 | one-off |
| Batch submit + ML-DSA-87 anchor | 2,000,000 | ≈ 0.30 | per non-empty batch |
| Agent registration (EVM) | ~800 k | ≈ 0.12 | per agent |
| EVM authorisation window | 500,000 | ≈ 0.075 | 69 opened so far — see below |
| Paused agent | 0 | **0** | no heartbeat, no lease, no cost |

## The number that matters: running cost

| Profile | Heartbeat | QOR/hour/agent | Per day if left on |
|---|---|---|---|
| `demo` (15-block lease) | ~1 / 8 s | **≈ 47** | ~1,100 — never leave this on |
| `steady` (60-block lease) | ~1 / 25 s | ≈ 15 | ~360 |
| Paused | — | 0 | 0 |

**Measured the hard way.** On 28 Nov the five hosts ran about three hours unattended with three agents, two of them on the 20-second demo lease. They went from 16–31 QOR each to **0.006–0.067** — roughly **10 QOR per host per hour**, ~50 QOR/hour across the fleet — and resurrected **50 times** while doing it. Nothing failed. It simply ran, exactly as configured, until it ran out of money.

Three things came out of that bill:

1. `startBudgetGuard` — a process below its role's floor logs `budget-floor` and exits 78, so it stops rather than draining.
2. `LZ_SKIP_AGENTS` — retire an agent on a host locally, for free, instead of paying to supervise something nobody is demoing.
3. The two 20-second-lease agents are the whole cost. **439 takeover requests and 249 approvals** are in the evidence pack, against 50 actual takeovers: that ratio is the ICD's rank-stagger rule not applying to a long-dead lease (see `LIMITS.md`), and it is the single biggest saving available.

## LLM

`gpt-5.4-mini`: 111 in / 53 out tokens per call, **≈ $0.000134 per call** — about 75,000 calls per $10. Not the constraint; QOR is.
