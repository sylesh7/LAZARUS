# Deploying LAZARUS (Phase 33)

Two machines, so a "resurrection" means something: a host that dies on one box is replaced by a host on another.

| Machine | Runs | Ports |
|---|---|---|
| MacBook (M1) | API, operator, content, HOST_A/B/C | 7300, 7200, 7101–7103 |
| VPS (Ubuntu 24.04, ~$6/mo) | HOST_D, HOST_E, watchtower | 7404, 7405 |

## 1. VPS bootstrap

As root: `bash deploy/vps-bootstrap.sh`. Then, as `lazarus`:

```bash
git clone <your-repo-url> ~/lazarus && cd ~/lazarus/backend && pnpm install --frozen-lockfile
mkdir -p ~/.lazarus && chmod 700 ~/.lazarus
```

## 2. Keys — only the roles that box runs

The VPS gets **only** `LZ_HOST_D_MNEMONIC`, `LZ_HOST_E_MNEMONIC`, `LZ_WATCHER_MNEMONIC` and `LZ_PEER_TOKEN`. **Never** copy OWNER, OPERATOR or ATTACKER.

```bash
# on the MacBook
grep -E '^(LZ_HOST_D_MNEMONIC|LZ_HOST_E_MNEMONIC|LZ_WATCHER_MNEMONIC|LZ_PEER_TOKEN)=' ~/.lazarus/keys.env > /tmp/vps.env
scp /tmp/vps.env lazarus@<vps-ip>:~/.lazarus/keys.env && rm /tmp/vps.env
ssh lazarus@<vps-ip> 'chmod 600 ~/.lazarus/keys.env'
scp ~/.lazarus/deployments.json ~/.lazarus/hosts.json lazarus@<vps-ip>:~/.lazarus/
```

`account(role)` throws `missing LZ_<ROLE>_MNEMONIC` for any role that is not present. That is the guard, not a bug: the VPS **cannot** act as the owner or the operator even if it is compromised.

Then edit `hosts.json` on **both** machines so every URL is reachable from the other side — `HOST_D`/`HOST_E` at `http://<vps-ip>:7404`/`:7405`, and `HOST_A/B/C` at the MacBook's tunnel names.

## 3. systemd (VPS)

```bash
cp deploy/lazarus-host@.service deploy/lazarus-watchtower.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now lazarus-host@HOST_D lazarus-host@HOST_E lazarus-watchtower
journalctl -u lazarus-host@HOST_D -f
```

`RestartSec=60` on the hosts is deliberate: a host killed by the public button must stay dead long enough for the takeover to complete (one demo lease + grace, 15 + 6 blocks ≈ 21–40 s). It then rejoins as a BACKUP, ready for the next kill. The watchtower uses `RestartSec=10` — it has no reason to stay down.

## 4. Exposing the MacBook

It is behind NAT, and WebAuthn needs a secure context on a stable name. Cloudflare Tunnel (free) works; `deploy/cloudflared-config.yml` is the config.

```bash
brew install cloudflared && cloudflared tunnel login
cloudflared tunnel create lazarus
cp deploy/cloudflared-config.yml ~/.cloudflared/config.yml   # edit <your-domain>
cloudflared tunnel route dns lazarus api.<your-domain>       # repeat per hostname
cloudflared tunnel run lazarus
```

Then set `LZ_RP_ID=app.<your-domain>` and `LZ_ORIGIN=https://app.<your-domain>` and restart the API. **Passkeys are bound to the RP ID, so the owner must be registered again** after moving off `localhost` — budget a minute for it in the run-through, not during the recording.

## 5. Budgets

`startBudgetGuard` runs in every host, the operator and the watchtower. A process whose balance falls below its floor logs `budget-floor` and exits **78**; systemd restarts it and it exits again until it is refunded. Loud, not leaky.

| Role | Floor | Why |
|---|---|---|
| `HOST_A…E` | 5 QOR | a few hundred heartbeats |
| `OPERATOR` | 50 QOR | batches, anchors, owner-action posts |
| `WATCHER` | 1,005 QOR | the 1,000 QOR challenge bond must stay intact |

Override one with `LZ_FLOOR_<ROLE>` (uqor), or turn the guard off with `LZ_BUDGET=0`.

**The reason this exists.** On 28 Nov the five hosts ran ~3 h unattended with three agents, two on the 20-second demo lease. They went from 16–31 QOR each to **0.006–0.067** — roughly 10 QOR per host per hour — and resurrected **50 times** doing it. Nothing broke; it just ran. A floor would have stopped it after the first hour. Run the demo profile only while recording, use `LZ_SKIP_AGENTS` for agents you are not demoing, and PAUSE the rest.
