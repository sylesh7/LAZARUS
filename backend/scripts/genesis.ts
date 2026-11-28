import { account } from "@lazarus/core/env";
import { createAgent, type Profile } from "@lazarus/core/genesis";
import { signDigest } from "@lazarus/core/pq";

const arg = (k: string, d?: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const owner = await account("OWNER");
const rec = await createAgent({
  name: arg("name", `researcher-${Date.now()}`)!,
  profile: (arg("profile", "demo") as Profile),
  task: { title: arg("title", "Post-quantum readiness briefing")!, pages: (arg("pages", "1,2,3,4,5,6")!).split(",").map(Number) },
  depositUqor: BigInt(Math.round(Number(arg("deposit", "5")) * 1e6)),
  ownerPubkey: owner.pqc.publicKey,
  signRegister: async (d) => signDigest(owner.pqc.secretKey, d),
});
console.log(JSON.stringify(rec, null, 2));
