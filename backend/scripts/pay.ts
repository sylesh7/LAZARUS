/**
 * `pnpm pay <FROM_ROLE> <TO_ROLE> <QOR> [--send]` — move QOR between our own
 * roles with a hybrid MsgSend. Dry run unless --send.
 *
 * The funder reserve was swept into the roles in Phase 4, so host top-ups now
 * come from OPERATOR (which holds the working float), not from the funder.
 */
import { MSG_SEND_TYPE_URL } from "@qorechain/sdk";
import { account, ROLES, type Role } from "@lazarus/core/env";
import { sendNative, type Msg } from "@lazarus/core/native";
import { uqorToQor } from "@lazarus/core/bytes";
import { makeRest } from "@lazarus/core/rest";
import { evidence } from "@lazarus/core/log";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const SEND = process.argv.includes("--send");
const [from, to] = args.slice(0, 2) as Role[];
const qor = Number(args[2]);
if (!ROLES.includes(from) || !ROLES.includes(to) || !Number.isFinite(qor) || qor <= 0) {
  console.error(`usage: pnpm pay <FROM> <TO> <QOR> [--send]   roles: ${ROLES.join(" ")}`);
  process.exit(1);
}
const amount = BigInt(Math.round(qor * 1e6));
const src = await account(from);
const dst = await account(to);
const rest = makeRest();
const have = BigInt(await rest.getBalance(src.cosmos).catch(() => "0"));
console.log(`${from} ${src.cosmos}  has ${uqorToQor(have)}`);
console.log(`${to}   ${dst.cosmos}  gets ${uqorToQor(amount)}`);
if (have < amount) {
  console.error(`insufficient: ${from} holds ${uqorToQor(have)}`);
  process.exit(1);
}
if (!SEND) {
  console.log("dry run — add --send to execute");
  process.exit(0);
}
const msg: Msg = {
  typeUrl: MSG_SEND_TYPE_URL,
  value: { fromAddress: src.cosmos, toAddress: dst.cosmos, amount: [{ denom: "uqor", amount: amount.toString() }] },
};
const r = await sendNative(src, [msg], { kind: "send" });
evidence("role-pay", r.transactionHash, { from, to, uqor: amount.toString() });
console.log(`sent: ${r.transactionHash}`);
