import { RestClient } from "@qorechain/rdk";
import { account, NET, ROLES } from "@lazarus/core/env";
import { politeFetch } from "@lazarus/core/polite";
import { uqorToQor } from "@lazarus/core/bytes";

const rest = new RestClient(NET.rest, { fetch: politeFetch as any });
console.log("role       qor1 (native)                                     0x (EVM)                                    balance");
for (const role of ROLES) {
  const a = await account(role);
  const bal = BigInt(await rest.getBalance(a.cosmos).catch(() => "0"));
  console.log(`${role.padEnd(10)} ${a.cosmos.padEnd(48)} ${a.evm}  ${uqorToQor(bal)}`);
}
