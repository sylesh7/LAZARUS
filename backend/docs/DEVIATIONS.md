# LAZARUS backend — deviations + build log

Two things live here:

1. **Deviations** — rule 4 of `LAZARUS-Backend.md`: if reality disagrees with the document, reality wins; note it.
2. **Build log** — after every phase: what was built, which files, gate status. This is the recovery point. If you are a new session or a compacted one, **read the build log first**: the last `✅` row is where we are, and the next phase is the next heading in `LAZARUS-Backend.md`.

---

## Where we are

| | |
|---|---|
| **Last green gate** | `pnpm gate 0` ✅ |
| **Next phase** | **Phase 1** — keys, roles, logging, polite fetch, funding (`LAZARUS-Backend.md` line 674) |
| **Blocked on** | nothing in code. P12+ is blocked on 10,000 QOR landing in OPERATOR. |
| **Workspace root** | `lazarus/backend/` (run every `pnpm` command from there) |
| **Node / pnpm** | v22.23.5 (`.nvmrc`) / 9.15.9 — new shell: `nvm use 22` |

---

## Phase ledger — 35 phases, P0 → P34

`✅` green gate · `🔨` in progress · `⬜` not started. "Line" = heading in `LAZARUS-Backend.md`.
Gates are **cumulative**: `pnpm gate 12` re-runs every check of P0…P12. Never start N+1 until gate N is GREEN.

| | Phase | Line | St |
|---|---|---|---|
| **PART 0 — Ground** (7) | | | |
| | 0 · Tooling and repo bootstrap | 335 | ✅ |
| | 1 · Keys, roles, logging, polite fetch, funding | 674 | ⬜ |
| | 2 · Robust REST (rate limits, wrapped posts, incremental search) | 1035 | ⬜ |
| | 3 · Native-lane sender and PQC key registration | 1252 | ⬜ |
| | 4 · EVM helpers and authorisation windows | 1473 | ⬜ |
| | 5 · Wire codec, digests and golden vectors | 1688 | ⬜ |
| | 6 · Post-quantum helpers (ML-DSA-87, Shamir, QoreSeal, KEM) | 1955 | ⬜ |
| **PART A — Contract** (5) | | | |
| | 7 · Hardhat project, PQC interface, precompile mocks | 2281 | ⬜ |
| | 8 · `LazarusControl`: registration, owner key, bonds | 2468 | ⬜ |
| | 9 · Takeover fencing tests | 2927 | ⬜ |
| | 10 · Equivocation and retire tests, ABI sync | 3014 | ⬜ |
| | 11 · Deploy to Diana, real ML-DSA-87 on chain | 3138 | ⬜ |
| **PART B — Rollup** (6) | | | |
| | 12 · Create `lazarus-1`, bond the submitter | 3343 | ⬜ |
| | 13 · Inbox feed and Mirror (replay to head) | 3489 | ⬜ |
| | 14 · Deposits, L2 transfers, Mirror vs live chain | 3781 | ⬜ |
| | 15 · Operator batcher (anchored ML-DSA-87 batches) | 3845 | ⬜ |
| | 16 · Settlement receipts | 4080 | ⬜ |
| | 17 · Withdrawal executor (L2 → L1) | 4171 | ⬜ |
| **PART C — Hosts** (8) | | | |
| | 18 · Host daemon skeleton | 4320 | ⬜ |
| | 19 · The lease engine (pure, table-tested) | 4656 | ⬜ |
| | 20 · Heartbeats, observation, self-fencing; gas calibration | 4862 | ⬜ |
| | 21 · Agent runtime, memory graph, LLM, paid content | 5134 | ⬜ |
| | 22 · Memory vault (epoch keys, encrypted checkpoints) | 5554 | ⬜ |
| | 23 · Genesis, host bonds, holder runs the task | 5948 | ⬜ |
| | 24 · Takeover protocol (requests, approvals, shard release) | 6269 | ⬜ |
| | 25 · **Resurrection, live** — the money demo | 6600 | ⬜ |
| **PART D — Watchtower** (2) | | | |
| | 26 · Batch watchtower (fraud challenge, slash 1,000 QOR) | 6762 | ⬜ |
| | 27 · Equivocation watch (slash a cloned host) | 6946 | ⬜ |
| **PART E — Healing + owner** (5) | | | |
| | 28 · Surgical Rewind (provenance taint) | 7079 | ⬜ |
| | 29 · Forget (memory-epoch shredding) — **optional, "if time permits"** | 7364 | ⬜ |
| | 30 · Owner control API (passkey + ML-DSA-87 owner key) | 7467 | ⬜ |
| | 31 · Read API, event stream, demo controls (frontend contract) | 7830 | ⬜ |
| | 32 · Incident reports and voice intent | 8324 | ⬜ |
| **PART F — Ship** (2) | | | |
| | 33 · VPS deployment (hosts D/E + watchtower), budgets | 8464 | ⬜ |
| | 34 · Measured demo run, evidence pack, submission docs | 8646 | ⬜ |

**Only P29 is optional.** The other 34 are load-bearing. P25 (resurrection) is the demo centrepiece; P11 and P12 are the two hard external dependencies (precompiles live, 10k QOR staked).

---

## Deviations

| # | Doc says | Reality / what we did | Why it is safe |
|---|---|---|---|
| D1 | Repo root is `lazarus/` | Workspace root is `lazarus/backend/`; `lazarus/frontend/` is the frontend person's tree | Same monorepo internals (`packages/`, `services/`, `gates/`, `contracts/`); only the root path moved. All doc-relative paths hold inside `backend/`. |
| D2 | Node 22 LTS ("must print v22.x") | Node **v22.23.5** via nvm, pinned by `backend/.nvmrc`; `nvm alias default 22` set | Exactly the required major. |
| D3 | pnpm 9.15.9 | pnpm **9.15.9** via corepack (machine default was 9.15.0) | Matches `packageManager` in root `package.json`. |

### Facts re-verified against reality

| Date | Check | Result |
|---|---|---|
| 27 Nov 2026 | `npm view` on the four pinned chain packages | `@qorechain/rdk@0.9.0`, `@qorechain/sdk@0.14.0`, `@qorechain/evm@0.14.0`, `@qorechain/qoreseal@0.1.0` all exist at exactly the pinned versions. Doc's F-table dependencies are real. |
| 27 Nov 2026 | nested SDK copy (Phase 0.3 note) | `@qorechain/rdk@0.9.0` does pull a nested `@qorechain/sdk@0.10.x`. Expected, not an error. |

---

## Build log

### ✅ Phase 0 — Tooling and repo bootstrap · 27 Nov 2026 · `pnpm gate 0` GREEN

Toolchain installed: Node v22.23.5 (nvm, set as default), pnpm 9.15.9 (corepack). `pnpm install` → 145 packages, all 4 `@qorechain` packages present in `packages/core/node_modules/@qorechain/`.

| File | What it is |
|---|---|
| `.nvmrc` | pins Node 22 (extra, not in doc — stops a stray Node 24 shell breaking a gate) |
| `package.json` | workspace root; scripts `gate`, `test`, `typecheck`, `keys:new`, `accounts` |
| `pnpm-workspace.yaml` | `packages/*`, `services/*`, `contracts` |
| `tsconfig.base.json` / `tsconfig.json` | ESM, ES2022, `strict`, `noEmit`; root tsconfig is what `pnpm typecheck` reads |
| `vitest.config.ts` | test globs; `pool: "forks"`, `singleFork` (8 GB RAM) |
| `.gitignore` | + `.lazarus-tmp/` (the Phase 0 stub state dir) |
| `.env.example` | non-secret settings only — `LZ_ROLLUP_ID=lazarus-1`, `LZ_LLM=mock` |
| `packages/core/package.json` | `@lazarus/core`, `exports: { "./*": "./src/*.ts" }` — that is why imports are `@lazarus/core/env` with no extension |
| `packages/core/src/env.ts` | **TEMPORARY STUB** — only `STATE_DIR`. Phase 1.1 replaces the whole file. |
| `gates/types.ts` | `Check` / `GateCtx`; check kinds `unit` \| `read` \| `paid` |
| `gates/args.ts` + `gates/args.test.ts` | `parseGateArgs`; phase 0–34, `--unit-only`, `--redo <id>` |
| `gates/gate.ts` | cumulative runner: runs every check of phases 0…N. `paid` checks run once, save to `$STATE_DIR/gates/<id>.json`, then re-`verify()` read-only. |
| `gates/checks/p00.ts` | `p00-gate-selftest` |
| `docs/DEVIATIONS.md` | this file |

**Gotchas for later:** the gate's `paid` memo means a re-run never re-spends QOR — use `--redo <checkId>` to force one. `gates/gate.ts` imports `@lazarus/core/env`, so Phase 1 must keep exporting `STATE_DIR`.

### ⬜ Phase 1 — Keys, roles, logging, polite fetch, funding

Not started. Will create: `packages/core/src/env.ts` (real one, replaces stub), `bytes.ts`, `log.ts`, `polite.ts`, `scripts/keys-new.ts`, `scripts/accounts.ts`, `gates/checks/p01.ts`.
Needs out-of-band: faucet × 10 accounts, and 13,180 QOR from the funder to OPERATOR / WATCHER / ATTACKER.
