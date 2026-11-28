# LAZARUS — threat model

One row per threat. "On chain" is what a third party can check for themselves; "residual" is what we do **not** claim to stop.

| Threat | Defence | What is checked on chain | Residual risk |
|---|---|---|---|
| The holder's machine dies | lease expiry judged from chain heights + t-of-n takeover | `recordTakeover` with ≥ threshold ML-DSA-87 approvals verified by the `pqcVerify` precompile against each host's registered key | downtime of about one lease + grace (measured: **66 s** to the takeover, **99 s** to resumed work) |
| A host lies that the holder is dead | every approver checks the lease itself, from chain heights, before approving | approvals bind the epoch and the old holder; the holder cannot approve its own replacement (`HolderCannotApprove`) | t colluding hosts can force a takeover. They cannot steal: the wallet moves to a new epoch key announced on chain, and the owner can retire the agent |
| A cloned host — two processes, one key | two different heartbeats signed for one `(epoch, seq)` is proof | `reportEquivocation` re-verifies **both** signatures with `pqcVerify` and slashes the bond | only detected if both heartbeats reach the inbox; a clone that stays silent is invisible |
| A wrong rollup batch | the watchtower re-executes every batch with the chain's own transition rule | `x/rdk` fraud proof; the submitter's bond is slashed, half burned, half to the challenger | needs one honest watcher online inside the 3,600 s challenge window |
| Harvest-now-decrypt-later against key shares and memory | ML-KEM-1024 (FIPS 203) sealing to on-chain registered KEM keys, Shamir 3-of-5 | KEM keys registered on chain; checkpoint commitments are SHA3-256 | metadata is public: post sizes, timing, who posted and when |
| Quantum forgery of approvals or owner actions | ML-DSA-87 (FIPS 204) everywhere that authorises anything | `pqcVerify` precompile; `pqcKeyStatus` possession check | the owner's passkey is P-256 — **presence only**, never trusted by a host or the contract |
| A poisoned web source | provenance graph + Surgical Rewind over the descendant closure | SURGERY post naming every removed id, and a new checkpoint commitment | *detection* of the poison is heuristic (a flag on the source); the *removal* is exact |
| A stolen owner laptop | two factors: Touch ID **and** a PRF-unlocked ML-DSA-87 key | the owner key hash is fixed at registration and cannot be changed | an unlocked, unattended laptop can approve actions |
| The operator censors the inbox | based sequencing — anyone can post to the inbox | inbox entries are ordinary L1 transactions | batches can be delayed until another submitter bonds |
| A host serves a tampered checkpoint | the blob is addressed by its SHA3-256 commitment, which is in the signed CHECKPOINT post | commitment on chain; the owner decrypts with its own key | a host can refuse to serve (availability), which the replication factor of ≥ 3 is for |

## The one distinction worth repeating

**The passkey is not an authorisation.** Touch ID proves a human is present and, because the WebAuthn challenge *is* the 32-byte action digest, that the human was present for *that exact action*. It is P-256 and therefore not quantum-safe, and it is verified by our API and nowhere else. Every host and the contract trust exactly one thing: the **ML-DSA-87 signature** over the same digest. If the API were compromised, it could lie about Touch ID — and still could not produce a valid owner action.
