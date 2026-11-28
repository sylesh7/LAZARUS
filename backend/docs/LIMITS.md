# LAZARUS — limits

What this system does **not** do. Written while building it, not afterwards; each entry names the phase it came from.

## Forget removes our copies only (P29)

After `FORGET(mem)`, our hosts hold **no ciphertext** of that period and new checkpoints never contain it. But the **MEMKEY envelopes for the old epoch stay on chain**, sealed to each recipient's ML-KEM-1024 key. Anyone who kept a copy of an old blob *and* holds a recipient's ML-KEM secret can still read their own copy. Forget cannot erase data someone has already taken or decrypted.

The shred is also **best-effort across peers**: a host that is unreachable when the holder shreds keeps its copy of the blob. The holder logs `shredded` with the number of peer deletions that actually succeeded, so a partial shred is visible rather than silent, and `pnpm gate 29` checks every *reachable* host.

*(More limits are added as the remaining phases land; P34 collects the full list.)*
