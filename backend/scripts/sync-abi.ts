import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const art = JSON.parse(readFileSync("contracts/artifacts/contracts/LazarusControl.sol/LazarusControl.json", "utf8"));
mkdirSync("packages/core/abi", { recursive: true });
writeFileSync("packages/core/abi/LazarusControl.json", JSON.stringify({ abi: art.abi, bytecode: art.bytecode }, null, 2));
console.log(`synced ABI (${art.abi.length} entries) and bytecode (${(art.bytecode.length - 2) / 2} bytes)`);
