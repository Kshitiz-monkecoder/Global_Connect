import fs from "node:fs";
import path from "node:path";

const actionsDir = path.join("src", "server", "actions");
const publicActions = new Set([
  "src/server/actions/enquiries.ts:createEnquiry",
  "src/server/actions/enquiries.ts:subscribeNewsletter",
  "src/server/actions/currency.ts:setDisplayCurrency",
]);

let failed = 0;
let checked = 0;

for (const file of fs.readdirSync(actionsDir)) {
  if (!file.endsWith(".ts")) continue;
  const full = path.join(actionsDir, file);
  const normalized = full.replace(/\\/g, "/");
  const source = fs.readFileSync(full, "utf8");
  if (!/"use server"/.test(source)) continue;

  const matches = [...source.matchAll(/export\s+async\s+function\s+(\w+)\s*\(/g)];
  for (let i = 0; i < matches.length; i += 1) {
    const match = matches[i];
    const name = match[1];
    const key = `${normalized}:${name}`;
    checked += 1;
    const start = match.index;
    const end =
      i + 1 < matches.length ? matches[i + 1].index : source.length;
    const segment = source.slice(start, end);
    const firstAwait = segment.match(/await\s+([A-Za-z_$][\w$.]*)\s*\(/);
    const firstAwaitName = firstAwait?.[1] ?? "";
    const hasGuard =
      firstAwaitName === "assertUser" || firstAwaitName === "assertAdmin";

    if (publicActions.has(key)) {
      if (hasGuard) {
        console.log(`FAIL ${key}: public action unexpectedly guarded`);
        failed += 1;
      }
      continue;
    }
    if (!hasGuard) {
      console.log(
        `FAIL ${key}: first await is not assertUser/assertAdmin (${firstAwaitName || "none"})`
      );
      failed += 1;
    }
  }
}

console.log(`${checked - failed}/${checked} server actions guarded correctly`);
if (failed > 0) process.exitCode = 1;
