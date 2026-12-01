# LAZARUS — frontend ⇄ backend wiring log

The build log for connecting the Next.js console to the live API, kept the same
way as `backend/docs/DEVIATIONS.md`: one section per page, what was wired, which
files changed, and anything the obvious approach would have got wrong.

Backend: 35/35 phases, `pnpm gate 29` GREEN, all four paid demos run live.
Frontend: built by sylesh7 against a mock layer (`frontend/mock/`).

| | |
|---|---|
| **API base** | `http://localhost:7300` (`NEXT_PUBLIC_LZ_API`) |
| **Mock switch** | `NEXT_PUBLIC_LZ_MOCK=1` turns the mock layer on. Unset/`0` ⇒ real API, and every `if (MOCK)` branch plus its `import("@/mock/…")` is dropped from the bundle |
| **Contract** | `services/api/src/types.ts` is the single source of truth; `frontend/lib/types.ts` holds a marked copy |
| **Contract check** | `cd frontend && npm run contract` ⇒ **12/12 PASS** against the live API |
| **Next page to wire** | **Agents list** (`app/(app)/agents/page.tsx`) |

---

## Contract audit — every endpoint the UI calls, against the live API

Done before touching any page, so wiring day is a base-URL change and not a
discovery exercise. `lib/api.ts` calls 19 endpoints.

| Endpoint | Live? | Shape matches `lib/types.ts`? |
|---|---|---|
| `GET /v1/config` | ✅ | ✅ exact |
| `GET /v1/agents` | ✅ | ✅ full `AgentDetail[]`, incl. `hosts[]` with `state`/`bond`/`slashed`/`rank` |
| `GET /v1/agents/:id` | ✅ | ✅ |
| `GET /v1/agents/:id/memory` | ✅ | ✅ `checkpointId, epoch, memEpoch, step, done, skip, nodes[]` |
| `GET /v1/agents/:id/timeline` | ✅ | ✅ `seq, height, kind, posterRole, summary, blockUrl` |
| `GET /v1/batches` | ✅ | ⚠️ **was missing 3 fields — fixed below** |
| `GET /v1/receipts/:i` | ✅ | ✅ `{receipt, verification}`, `valid: true`, `mode: "chain"` |
| `POST /v1/receipts/verify` | ✅ | ✅ |
| `GET /v1/metrics` | ✅ | ✅ `resurrections, timing, liveResurrectionGate` |
| `GET /v1/evidence` | ✅ | ✅ |
| `GET /v1/catalog` | ❌ **404** | ⚠️ **did not exist — added below** |
| `GET /v1/reports/:hash` | ✅ | ✅ |
| `POST /v1/owner/register/options` | ✅ | ✅ |
| `POST /v1/owner/register/verify` | ✅ | ✅ |
| `POST /v1/actions/prepare` | ✅ | ✅ |
| `POST /v1/agents/prepare` | ✅ | ✅ |
| `POST /v1/approvals/submit` | ✅ | ✅ |
| `POST /v1/demo/kill` | ✅ | ✅ |
| `POST /v1/voice/intent` | ✅ | ✅ |

**Result: 17 of 19 matched already.** Two genuine gaps, both backend-side, both
fixed in commit 1. Nothing in the frontend had to change to accommodate the
backend, which is what the shared `types.ts` bought.

### Runtime prerequisite, not a code gap

`GET /v1/owners` returns `[]` — **no passkey owner is registered yet**. The
owner console, every owner action and agent creation all need one. That is a
one-time runtime step (register a passkey in the browser), not a wiring change,
and it is done as part of the Owner page.

---

## ✅ Commit 1 — backend contract gaps + this log

| File | What changed |
|---|---|
| `backend/services/api/src/read.ts` | **`/v1/batches`**: serve `txCount`, `submittedAt`, `finalizedAt`. `listBatches` already fetched the whole `BatchView`; the mapper was dropping them. The rollup page needs all three to show a batch's remaining challenge window. Note `submittedAt`/`finalizedAt` are **block heights, not timestamps** — `BatchView` documents that releases before 0.6.0 treated them as time and broke every challenge deadline computed from them. |
| `backend/services/api/src/read.ts` | **`/v1/catalog`**: new. Proxies the content service's own `/catalog`. |
| `backend/services/api/src/types.ts` | `Catalog` added to the ICD. The frontend had declared it *outside* its copied-from-backend block, i.e. invented locally — so it was the one type with no single source of truth. |

**Why `/v1/catalog` is a proxy and not a copy.** The content service is what
actually sells the pages and sets `priceUqor`. Re-declaring the catalog in the
API would make the UI quote a price that drifts the moment the content service
changes one, and a stale page list would let an owner commission an agent to
read a page that no longer exists. It proxies with a 5 s timeout and, on
failure, returns `{pages: [], error}` with HTTP 200 rather than a 500 — the page
picker degrades to "no pages available" instead of taking the whole owner
console down because a side service hiccuped.

**Verified live:** `/v1/catalog` returns 5 pages including id 4
`"Vendor notes (UNTRUSTED)"` — the prompt-injection page the Phase 28 rewind
demo puts into `task.skip`, so the memory graph can label it by title instead of
a bare number. `/v1/batches` now returns 9 keys, and the rejected fraud batch
reads `{index: 2, status: "rejected", txCount: 64, submittedAt: 10926871}`.

---

## ✅ Commit 2 — `ownerKeyHash`, and the frontend's checker goes 12/12

`frontend/scripts/contract.mjs` (written by sylesh7) validates every response
against `lib/types.ts`. Run against the live API it was **11/12**, failing:

```
✗ [F7] agent detail: missing "ownerKeyHash"
```

A real contract drift, and **the frontend was the correct side.** The backend's
`AgentDetail` never declared `ownerKeyHash`; the frontend had added it to its
copy. It is needed: `/v1/actions/prepare` returns 403 *"this owner does not own
that agent"* when the agent's on-chain owner key hash does not match the
registered owner (`actions.ts:33`). That is the right rejection, but a poor
thing for a user to discover by clicking — the console should disable owner
controls for an agent that is not theirs. So the field is now served.

| File | What changed |
|---|---|
| `backend/services/api/src/types.ts` | `ownerKeyHash` added to `AgentDetail`, with why |
| `backend/services/api/src/read.ts` | `summarize()` returns `o.view.ownerKeyHash` (already read from the contract, just not forwarded) |

**`npm run contract` ⇒ 12/12**, including the SSE stream and the new catalog.

### Local setup for whoever runs this next

`frontend/.env.local` is gitignored, so create it:

```
NEXT_PUBLIC_LZ_API=http://localhost:7300
NEXT_PUBLIC_LZ_REPO=https://github.com/sylesh7/LAZARUS
```

**Do not set `NEXT_PUBLIC_LZ_MOCK`.** Setting it to `1` restores the mock layer;
unset or `0` uses the live API. Frontend deps install with **npm**
(`package-lock.json`), not pnpm — the backend is the pnpm workspace.

Services that must be up for the console to work:

| Service | Port | Needed for |
|---|---|---|
| `pnpm api` | 7300 | everything |
| `pnpm content` | 7200 | `/v1/catalog` (page picker, source titles) |
| `pnpm hosts:local` | 7101–7105 | host state, `/status`, blob reads, memory |
| `pnpm watchtower` | — | fraud + equivocation watching |
