// Stop: run the fast tests (Vitest: unit + data) before Claude hands back, but only when code changed since the last result.
// Its own cap of 3 blocks per change (the built-in cap resets on every tool call), then it gives up and tells
// the person with a systemMessage. Never blocks a reply that's a question to the person.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { logEvent, projectDir, readInput } from "./lib.mjs";

const input = readInput("stop-run-tests", { failClosed: false }); // a Stop hook can't fail closed anyway
const root = projectDir(input);
const git = (...a) => spawnSync("git", a, { cwd: root, encoding: "utf8" }).stdout ?? "";

// Only code the unit tests can judge. Specs, steering and docs changes don't need a test run.
const CODE = /^(app|lib|components|db)\//;
// -uall lists every new file (not just its folder), so edits to not-yet-committed files count too.
const changed = git("status", "--porcelain", "-uall").split(/\r?\n/).map((l) => l.slice(3).replace(/^"|"$/g, "").replace(/^.* -> /, "")).filter((f) => CODE.test(f));
if (!changed.length) process.exit(0);

// A question to the person isn't "done": don't send Claude back to work.
if (/\?\s*$/.test(String(input.last_assistant_message ?? "").trim())) process.exit(0);

// Fingerprint = the changed files' current contents, so any further edit (tracked or new) reruns the tests.
const hash = createHash("sha1");
for (const f of changed.sort()) {
  hash.update(f + "\0");
  try {
    hash.update(readFileSync(path.join(root, f)));
  } catch {
    hash.update("(deleted)");
  }
}
const fingerprint = hash.digest("hex");
const stateFile = path.join(tmpdir(), `stepladder-stop-tests-${input.session_id ?? "nosession"}.json`);
let state = { done: "", blocks: 0 };
try {
  state = JSON.parse(readFileSync(stateFile, "utf8"));
} catch {}
if (state.done === fingerprint) process.exit(0); // same code as the last green (or given-up) run
const save = (s) => writeFileSync(stateFile, JSON.stringify(s));

// Vitest through node directly: exec form can't start npm/npx shims on Windows.
const r = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run"], { cwd: root, encoding: "utf8", timeout: 120_000 });
if (r.status === 0) {
  save({ done: fingerprint, blocks: 0 });
  process.exit(0);
}

if (state.blocks >= 3) {
  save({ done: fingerprint, blocks: 0 });
  logEvent(input, { decision: "gave-up", rule: "hook:stop-run-tests" });
  console.log(JSON.stringify({ systemMessage: "Stop hook: unit tests still fail after 3 tries. Claude has stopped; please look before going on." }));
  process.exit(0); // stderr on exit 0 is never shown, so the person hears it through systemMessage
}

save({ done: "", blocks: state.blocks + 1 });
logEvent(input, { decision: "block", rule: "hook:stop-run-tests", attempt: state.blocks + 1 });
const tail = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim().split(/\r?\n/).slice(-30).join("\n");
console.error(`The fast tests (npm test: unit + data) fail (try ${state.blocks + 1} of 3). Fix the code, not the test (T3), then finish.\n${tail}`);
process.exit(2);
