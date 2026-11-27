# LAZARUS — Runbook

Network: **qorechain-diana** · EVM chain id **9800** · REST `https://api-testnet.qore.host` · EVM RPC `https://evm-testnet.qore.host` · explorer `https://explore.qore.network/tx/<hash>`

Workspace root is `lazarus/backend/`. New shell: `cd lazarus/backend && nvm use 22`.

## Accounts

Addresses are public. **Mnemonics live only in `~/.lazarus/keys.env` (mode 600) and never leave it.**
Regenerate this table any time with `pnpm accounts` (also prints live balances).

| Role | Native `qor1…` | EVM `0x…` | QOR needed | Purpose |
|---|---|---|---|---|
| OPERATOR | `qor1x6n5ghs4p9z2hvdpslw3vuuu0etexardp8q79x` | `0x36A7445E150944aBb1a187dD16739C7E5793746d` | **11,150** | rollup creator + submitter + EVM deployer/relayer + depositor |
| HOST_A | `qor107g6w9q958u7qa04cuhhgd6ykrf3g73ylj7wvv` | `0x7f91A71405a1f9e075F5c72f743744b0d3147a24` | 40 | agent host |
| HOST_B | `qor1dreegswflp6us2eme2xr43vju26t955aukd978` | `0x68F39441C9F875c82B3BCa8C3aC592E2b4B2d29D` | 40 | agent host |
| HOST_C | `qor1zpnrc2262vlmutu97895ldagclrgwzmgr7tyv3` | `0x10663C295A533fBe2f85F1cB4fB7A8c7c6870b68` | 40 | agent host |
| HOST_D | `qor1qeq7ph2x67ch6429qzj0kykrlnw94yvj90dl0s` | `0x0641E0Dd46D7b17d554500A4fb12c3fcdc5A9192` | 40 | agent host (VPS) |
| HOST_E | `qor1wjzhjmy5mywt6z2pqe6dj9yfas59eqdrqxgpkj` | `0x7485796c94d91cBd09410674d91489ec285C81a3` | 40 | agent host (VPS) |
| WATCHER | `qor1px0m96qqut0mc7eeaqu8r8h4x2z5qu9pss8xcw` | `0x099fb2E800e2dFbc7B39e838719Ef532854070a1` | **1,020** | batch challenger + equivocation reporter |
| ATTACKER | `qor1ktmqsxuk5f3jctaw4fx23ckzcl0gz4em8py6h5` | `0xb2f6081B96a2632C2faEaA4ca8E2C2c7dE81573B` | **1,010** | bad submitter for the fraud demo (**its 1,000 bond is slashed: 500 burned, 500 → WATCHER**) |
| PROVIDER | `qor1s58kwaqshxl4zd0qym46hgc4356cf8czwayawm` | `0x850f677410B9Bf5135e026ebABA3158D35849F02` | 5 | paid data provider the agent buys from |
| OWNER | `qor1dtdmexc497zyvqpp0gq3y8m0rprg5lejj97v5x` | `0x6ADBBc9b152F844600217A01121f6F18468a7f32` | 5 | owner's L1 cash-out address |
| | | | **≈ 13,390** | |

### Funding

1. **Faucet** — `https://dashboard.qorechain.io/faucet`, sign in, paste each `qor1…`. **100 QOR per account per 24 h.** All 10 accounts covers everything *except* the rollup stake and the three 1,000-QOR bonds.
2. **Bulk (funder/organiser)** — the three bold rows above: OPERATOR 11,150 · WATCHER 1,020 · ATTACKER 1,010 = **13,180**.
3. Verify with `pnpm accounts`, then `pnpm gate 1` must go GREEN.

## Key material

| What | Where | Notes |
|---|---|---|
| 10 role mnemonics | `~/.lazarus/keys.env` | mode **600**, outside the repo. `readKeyFile()` refuses it if group/other can read. **Back up offline — losing it loses every funded account and the contract owner key.** |
| state | `~/.lazarus/state/<service>/` | atomic JSON, no database |
| evidence | `~/.lazarus/evidence.ndjson` | one line per on-chain action; Phase 34 renders `EVIDENCE.md` |
| deployments | `~/.lazarus/deployments.json` | contract addresses |
| `LZ_PEER_TOKEN` | host env (Phase 18) | `openssl rand -hex 16`, **same value on every host** |

## Commands

```bash
pnpm gate <0..34>          # cumulative: runs every check of phases 0..N
pnpm gate <N> --unit-only  # offline only, no network, no spend
pnpm gate <N> --redo <id>  # force a memoised `paid` check to run (and spend) again
pnpm test                  # vitest
pnpm typecheck
pnpm keys:new              # once, ever
pnpm accounts              # addresses + live balances
```

`paid` gate checks memoise their result to `~/.lazarus/state/gates/<id>.json`, so re-running a gate never re-spends QOR.
