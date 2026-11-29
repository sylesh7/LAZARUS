#!/usr/bin/env bash
# Phase 33, step 1. Run once as root on a fresh Ubuntu 24.04 VPS.
set -euo pipefail

adduser --disabled-password --gecos "" lazarus
apt-get update && apt-get install -y curl git build-essential ufw
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs
corepack enable && corepack prepare pnpm@9.15.9 --activate

# 7404/7405 are HOST_D and HOST_E. Nothing else needs to be open.
ufw allow OpenSSH
ufw allow 7404/tcp
ufw allow 7405/tcp
ufw --force enable

echo "Now, as the lazarus user:"
echo "  git clone <your-repo-url> ~/lazarus && cd ~/lazarus/backend && pnpm install --frozen-lockfile"
echo "  mkdir -p ~/.lazarus && chmod 700 ~/.lazarus"
echo "Then copy ONLY the HOST_D, HOST_E and WATCHER mnemonics plus LZ_PEER_TOKEN (see docs/DEPLOY.md)."
