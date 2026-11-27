import { receiptFor, verifyReceipt } from "@lazarus/core/receipts";

const i = Number(process.argv[2]);
if (!Number.isInteger(i)) throw new Error("usage: pnpm receipt <batchIndex>");
const r = await receiptFor(i);
console.log(JSON.stringify(r, null, 2));
const v = await verifyReceipt(r);
console.log(`valid=${v.valid} mode=${v.mode}`, v.checks, v.reason ?? "");
if (!v.valid) process.exit(1);
