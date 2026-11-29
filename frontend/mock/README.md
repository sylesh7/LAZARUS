# Mock data (temporary)

Lets every app page run without the backend. It is switched on by `NEXT_PUBLIC_LZ_MOCK=1` in
`frontend/.env.local`; restart `npm run dev` after changing it. The header then shows a
**Mock data** badge.

| File | What it fakes |
| --- | --- |
| `server.ts` | every `services/api` route `lib/api.ts` calls, plus a chain simulation (blocks every 1.3 s, heartbeats, checkpoints, batches, kill → takeover → resurrection) |
| `eventsource.ts` | the `/v1/events` SSE stream |
| `passkey.ts` | the passkey prompt and its PRF output (the ML-DSA-87 owner key, its signatures and their verification stay real) |
| `data.ts` | fixtures: hosts, config, catalog, memory graphs |

Differences from the real system, on purpose: a batch finalizes about 60 s after submission (the
testnet window is 3,600 s), and a page reload restarts the simulation.

## Removing it

1. Delete this folder and the `NEXT_PUBLIC_LZ_MOCK` line in `.env.local`.
2. Delete the lines marked `// MOCK` in these four files (`grep -rn "MOCK" lib hooks components`):
   - `lib/api.ts`: the import and the first line of `call()`.
   - `lib/passkey.ts`: the import and the first line of `checkSupport`, `createOwnerPasskey`, `assertWithPrf`.
   - `components/shell/Header.tsx`: the import and the "Mock data" badge.
   - `hooks/useEvents.tsx`: the import; replace the two `if (MOCK) … else …` lines with
     `open(new EventSource(`${API}/v1/events`));`.
3. `npm run build`.
