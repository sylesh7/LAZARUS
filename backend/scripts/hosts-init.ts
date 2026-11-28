import { existsSync } from "node:fs";
import { PEERS_FILE, defaultPeers, savePeers } from "@lazarus/core/peers";

if (existsSync(PEERS_FILE) && !process.argv.includes("--force")) {
  console.log(`${PEERS_FILE} exists (edit it to point HOST_D/HOST_E at the VPS)`);
} else {
  savePeers(defaultPeers());
  console.log(`wrote ${PEERS_FILE} with local URLs 127.0.0.1:7101-7105`);
}
