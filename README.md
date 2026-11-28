# LAZARUS

**A post-quantum continuity protocol for AI agents: kill the machine an agent runs on, and it comes back on another host with the same identity, the same wallet and the same memory — proven on QoreChain.**

> Status, honestly: the resurrection is **live and measured** on QoreChain Diana. Two demos (batch fraud, cloned host) and the two-machine deployment are written, gated and staged but **not yet run** — see [Where we stand](#where-we-stand).

---

## The one-paragraph version

An agent is not a process; it is an identity with a lease. Five hosts bond against it. One of them holds a lease it must keep renewing with an ML-DSA-87-signed heartbeat posted to a rollup inbox. Its wallet seed exists only as 3-of-5 Shamir shares, each sealed to a host's ML-KEM-1024 key registered on chain. Its memory is a provenance DAG, encrypted under a rotating memory key and replicated as ciphertext. When the holder stops heartbeating, the other hosts see it on chain, independently agree it is dead, release their shares to a candidate, and the candidate rebuilds the wallet, rotates it, and records the takeover on chain against a quorum of post-quantum approvals verified by a precompile. The agent carries on from its last checkpoint.

## It works, and here is the number

A host was killed mid-task — step 3 of 6, holding a live agent — with `kill -9` through the same endpoint the public demo button uses:

| | |
|---|---|
| Takeover recorded on chain | **66.1 s** — epoch 7 under `HOST_E`, wallet rotated, 3-of-5 ML-DSA-87 approvals verified by `pqcVerify` |
| Work resumed | **99.5 s** — first new checkpoint at **step 3**, the exact step it died on. No work lost, none repeated |
| Then | checkpoint 2 at step 4. It carried on |
| Total resurrections observed | **50** |

Those numbers come from a gate that reads the chain, not from a log we wrote. Every transaction is in [`backend/evidence/EVIDENCE.md`](backend/evidence/EVIDENCE.md) — **1,024** of them across 30 kinds.

## What is on chain

| | |
|---|---|
| Network | QoreChain **Diana** testnet (`qorechain-diana`, EVM chain 9800) |
| `LazarusControl` | [`0x9dcb792febab3b8b03920c307db106fdf8bf9a94`](https://explore.qore.network/address/0x9dcb792febab3b8b03920c307db106fdf8bf9a94) — deployed at block 10869743 |
| Rollup | **`lazarus-1`** — qledger-v1, based sequencing, optimistic, 3,600 s challenge window, 9,900 QOR escrow |
| Evidence pack | [`backend/evidence/EVIDENCE.md`](backend/evidence/EVIDENCE.md) |

## Protocol Builders checklist

| Requirement | Where it is, in evidence |
|---|---|
| ML-DSA-signed settlement batches | `batch-submit` — batch 0 anchored at main-chain height 10871551, `anchored: true` |
| L2 → L1 withdrawal | `l2-withdraw-request` → `withdrawal-executed`, paid against a Merkle proof after the window |
| Verified settlement receipt | `pnpm receipt`, or `GET /v1/receipts/:batch` — verifies in `mode: "chain"` |
| Watchtower | re-executes **every** batch with the chain's own transition rule; both live batches validated, no false alarm. Fraud demo staged (`pnpm attack:bad-batch`) |
| Equivocation slashing | `reportEquivocation` verifies **both** heartbeat signatures on chain with `pqcVerify`. Swept 198 live heartbeats: zero false positives. Clone demo staged (`pnpm attack:clone`) |
| ML-KEM data protection | `genesis-shards`, `resurrection-deal`, MEMKEY posts — every share and memory key sealed to an on-chain ML-KEM-1024 key |
| Post-quantum authorisation | ML-DSA-87 on heartbeats, approvals, certificates, owner actions and batch anchors; verified by the `pqcVerify` precompile with `pqcKeyStatus` possession checks |
| Threat model | [THREAT_MODEL.md](THREAT_MODEL.md) |

## Architecture

```
          ┌──────────────── QoreChain Diana ────────────────┐
          │  LazarusControl (EVM)        x/rdk rollup       │
          │  epoch · holder · bonds      lazarus-1 inbox    │
          │  recordTakeover(pqcVerify)   qledger-v1 batches │
          └───────▲───────────────────────────▲─────────────┘
                  │ approvals (ML-DSA-87)     │ posts: heartbeat, checkpoint,
                  │                           │ shard deal, approval, surgery
   ┌──────────────┴───────────────┐           │
   │  5 hosts, one holds the lease│───────────┘
   │  HOST_A … HOST_E             │
   │   · heartbeat every lease/3  │      ┌──────────────┐
   │   · encrypted checkpoints    │◀────▶│  watchtower  │ re-executes every batch;
   │   · 3-of-5 ML-KEM shares     │      │  (WATCHER)   │ challenges a wrong one;
   └──────────────┬───────────────┘      └──────────────┘ slashes a cloned host
                  │ blobs (SHA3-256 addressed, ≥3 replicas)
   ┌──────────────┴───────────────┐      ┌──────────────┐
   │  api :7300                   │      │  operator    │ batches the inbox,
   │   Touch ID + ML-DSA-87 gate  │      │  (OPERATOR)  │ anchors, executes
   │   read API · SSE · voice     │      └──────────────┘ withdrawals
   └──────────────────────────────┘
```

Full layout and the byte-level wire formats: `backend/LAZARUS-Backend.md` §5–§6.

## Owner control: two factors, only one of them trusted

Every owner action — rewind, forget, withdraw, pause, resume, retire, and creating an agent — needs both:

1. **Touch ID**, where the WebAuthn challenge **is** the 32-byte action digest, so the fingerprint approves *that exact action*;
2. an **ML-DSA-87 signature** over the same digest by the owner key.

Hosts and the contract trust **only the second**. The passkey is P-256: a human-presence proof, checked by our API and nowhere else. If the API were compromised it could lie about the fingerprint — and still could not produce a valid owner action.

## Try it

```bash
cd backend
pnpm install
pnpm keys:new          # 10 role keys, written to ~/.lazarus/keys.env (mode 600)
pnpm env:check         # masks every secret; tells you what is missing
# fund the roles from the faucet, then:
pnpm pqc:register && pnpm deploy:control && pnpm rollup:create
pnpm hosts:init && pnpm genesis --name researcher-1 --profile steady --deposit 5

# five terminals
pnpm operator · pnpm hosts:local · pnpm content · pnpm watchtower · pnpm api

pnpm gate 25           # kills a holder and measures the resurrection
```

`pnpm gate <0..34>` is cumulative: it re-runs every earlier phase's checks. `unit` checks are offline, `read` checks hit the chain for free, and `paid` checks spend QOR once and then re-verify the saved result, so a re-run never re-spends.

## Where we stand

| | |
|---|---|
| **Live and measured** | resurrection (66 s / 99 s), 50 takeovers, anchored batches, a paid L1 withdrawal, verified receipts, the watchtower on both watches, the owner API, the read API + SSE, voice with GPT |
| **Written, gated, not yet run** | the fraud demo (needs ATTACKER's 1,000 QOR bond), the clone demo (needs gas in the rogue host), the live Rewind and Forget (need a funded holder), the two-machine VPS topology |
| **Why** | the hosts burned down to ~0.03 QOR each running unattended overnight — see [COSTS.md](COSTS.md). They need a top-up before the remaining live demos |

## Documents

| | |
|---|---|
| [THREAT_MODEL.md](THREAT_MODEL.md) | one row per threat: defence, what is checked on chain, residual risk |
| [LIMITS.md](LIMITS.md) | what this does **not** do |
| [COSTS.md](COSTS.md) | measured, including the overnight bill that paid for the budget guard |
| [AI_USAGE.md](AI_USAGE.md) | where AI is in the product and in the build, and what was verified by hand |
| [backend/docs/DEVIATIONS.md](backend/docs/DEVIATIONS.md) | every place reality disagreed with the build document, and why reality won |
| [backend/docs/DEPLOY.md](backend/docs/DEPLOY.md) | the two-machine topology and the key split |

## Credits

QoreChain `x/rdk` qledger-v1 with `@qorechain/rdk` (`planQledgerBatch`, `watchBatches`, `fraudProofForBatch`, `transitionRootValidator`) and `@qorechain/sdk` (ML-DSA-87, ML-KEM-1024 QoreSeal, unified accounts) · the Wicketgate submission's published findings on dual-lane accounts and registry selection · the QoreRollup mock-precompile testing pattern (`hardhat_setCode`) · `privy-io/shamir-secret-sharing` (audited) · `@simplewebauthn/server`.
