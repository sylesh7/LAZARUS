# LAZARUS — limits

What this system does **not** do. Written while building it, not afterwards.

## Keys and secrets

- **The wallet seed is whole in one machine's memory during a takeover.** The new holder reconstructs it from 3 of 5 ML-KEM-sealed shares. It is never on chain and never on disk in plaintext, but for that moment one process holds it entire. Mitigated by rotating it immediately: fresh shares are dealt to all five hosts *before* the takeover is recorded, so the seed that was assembled is already being retired.
- **`pqcKeyStatus` has no revocation.** A compromised host key cannot be un-registered on chain. It is handled by slashing, plus our own `slashed` set which both the lease engine and the contract honour.
- **t colluding hosts can force a takeover.** They cannot redirect funds: the wallet moves to the new epoch key, which is announced on chain where the owner can see it and retire the agent.

## Forget

Forget removes **our copies only**. After `FORGET(mem)` our hosts hold no ciphertext of that period and new checkpoints never contain it — but the **MEMKEY envelopes for the old epoch remain on chain**, sealed to each recipient's ML-KEM-1024 key. Anyone who kept a copy of an old blob *and* holds a recipient's ML-KEM secret can still read their copy. Forget cannot erase what someone has already taken or decrypted.

The shred is also **best-effort across peers**: a host that is unreachable when the holder shreds keeps its copy. The holder logs how many peer deletions actually succeeded, so a partial shred is visible rather than silent, and the gate checks every *reachable* host.

## The AI parts

- **AI precompiles on Diana are inactive**, so LLM calls run off chain. Only report hashes are anchored. A report's *text* is ours; its *facts* are on chain.
- **Poison detection is heuristic.** A suspicious source is caught by a flag, not a proof. What is exact is the *removal*: the descendant closure over the provenance graph, with every removed id named in the SURGERY post.
- **Voice can only ever propose.** Any state-changing intent comes back as a proposal the frontend must turn into Touch ID + an ML-DSA-87 signature. The route has no write path at all.

## Operations

- **Testnet only.** QoreChain Diana.
- **Single machine, for now.** Phase 33's two-machine topology (hosts D/E and the watchtower on a VPS) is written and ready — `deploy/` and `docs/DEPLOY.md` — but has not been run; there is no VPS yet. Until then "geographic separation" is not claimed, and `pnpm gate 33` stays red on purpose.
- **Heartbeats cost real money and the demo profile is expensive.** On 28 Nov the five hosts ran ~3 h unattended with two 20-second-lease agents: they went from 16–31 QOR each to **0.006–0.067**, about 10 QOR per host per hour, resurrecting **50 times**. Nothing broke; it simply ran. The budget guard now stops a process below its floor, but the honest statement is: run the demo profile only while recording.
- **Rule 4's stagger only works on a freshly dead lease.** `mayRequest` spaces candidates by `rank × graceBlocks` *after* `leaseUntil`, so once a lease has been dead a while every rank's window is in the past and all backups request at once — correct, but about 4× the posts it needs. This is a property of the ICD rule as specified.
