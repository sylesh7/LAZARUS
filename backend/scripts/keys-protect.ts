/** `pnpm keys:protect` — make the secret files readable by this user only (Windows and Unix). */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { KEYS_FILE } from "@lazarus/core/env";
import { assertPrivate, makePrivate } from "@lazarus/core/platform";

for (const f of [KEYS_FILE, fileURLToPath(new URL("../.env", import.meta.url))]) {
  if (!existsSync(f)) {
    console.log(`not found  ${f}`);
    continue;
  }
  makePrivate(f);
  assertPrivate(f);
  console.log(`protected  ${f}`);
}
