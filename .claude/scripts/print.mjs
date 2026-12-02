// node .claude/scripts/print.mjs <file> [file…]
// Used by skills to inject files with !`…` on Mac and Windows alike (`cat` isn't everywhere).
// Prints each file under a "==> path" line. A missing file prints a MISSING line instead of failing,
// because a failed injected command aborts the whole skill; the skill decides what to do about it.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const files = process.argv.slice(2);
if (!files.length) console.log("print.mjs: no files given.");
for (const f of files) {
  const p = path.resolve(ROOT, f);
  const inside = !path.relative(ROOT, p).startsWith("..");
  if (!inside || /(^|[\\/])\.env(\.|$)/.test(f)) {
    console.log(`==> ${f}\nREFUSED: only repo files, never .env files.\n`);
    continue;
  }
  if (!existsSync(p)) {
    console.log(`==> ${f}\nMISSING: ${f} doesn't exist.\n`);
    continue;
  }
  console.log(`==> ${f}\n${readFileSync(p, "utf8").trim()}\n`);
}
