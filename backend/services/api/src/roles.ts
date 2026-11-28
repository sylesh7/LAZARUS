import { evmToQor } from "@qorechain/sdk";
import { account, HOST_ROLES, ROLES } from "@lazarus/core/env";

let cache: Map<string, string> | undefined;
/** address (evm lowercase or qor1) → role name */
export async function roleIndex(): Promise<Map<string, string>> {
  if (cache) return cache;
  cache = new Map();
  for (const r of ROLES) {
    const a = await account(r);
    cache.set(a.evm.toLowerCase(), r);
    cache.set(a.cosmos, r);
  }
  return cache;
}
export const roleOf = async (addr: string) =>
  (await roleIndex()).get(addr?.startsWith("0x") ? addr.toLowerCase() : addr) ?? addr;
export const hostRoles = HOST_ROLES;
export { evmToQor };
