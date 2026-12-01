// Stop hook: when Claude says it's done, run the unit tests.
// Failing tests → exit 2, and the output goes back to Claude, which has to keep working.
// Instructions in CLAUDE.md ("always run tests") are a request; this is a guarantee.
// Plain Node (no shell), so it runs the same on macOS and Windows.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const MAX_BLOCKS = 3; // never trap Claude in a loop: after 3 blocks in one session, let it stop and report

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  // no or bad input: still run the tests
}

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const counterFile = path.join(tmpdir(), `stepladder-stop-hook-${input.session_id ?? "nosession"}.json`);
let blocks = 0;
try {
  blocks = JSON.parse(readFileSync(counterFile, "utf8")).blocks ?? 0;
} catch {}

const vitest = path.join(root, "node_modules", "vitest", "vitest.mjs");
const run = spawnSync(process.execPath, [vitest, "run", "--reporter=dot"], { cwd: root, encoding: "utf8", timeout: 110_000 });
const output = `${run.stdout ?? ""}${run.stderr ?? ""}`.trim();

if (run.status === 0) {
  try { writeFileSync(counterFile, JSON.stringify({ blocks: 0 })); } catch {}
  process.exit(0);
}

if (blocks >= MAX_BLOCKS) {
  console.error(`Stop hook: unit tests still fail after ${MAX_BLOCKS} attempts. Stopping anyway; tell the user the tests are failing.`);
  process.exit(0);
}

try { writeFileSync(counterFile, JSON.stringify({ blocks: blocks + 1 })); } catch {}
const tail = output.split(/\r?\n/).slice(-40).join("\n");
console.error(
  `Stop hook: the unit tests are failing, so this work isn't done yet (attempt ${blocks + 1} of ${MAX_BLOCKS}).\n` +
    `Fix the cause, run \`npm test\` until it is green, then finish.\n\n${tail}`,
);
process.exit(2);
