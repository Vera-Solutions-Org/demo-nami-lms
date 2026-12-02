// npm run test:hooks: pipes JSON into each hook and checks the exit code, one case per route.
// Run it on a Mac and on a Windows laptop before relying on the hooks.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const hook = (name) => path.join(ROOT, ".claude", "hooks", name);
const env = { ...process.env, CLAUDE_PROJECT_DIR: ROOT, HOOK_TEST: "1" };

const bash = (command) => ({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command }, cwd: ROOT, session_id: "hook-test" });
const ps = (command) => ({ ...bash(command), tool_name: "PowerShell" });
const skillCmd = (command) => ({ hook_event_name: "PreSkillShellCommand", command, cwd: ROOT, session_id: "hook-test" });
const edit = (file_path) => ({ hook_event_name: "PreToolUse", tool_name: "Edit", tool_input: { file_path }, cwd: ROOT, session_id: "hook-test" });

const cases = [
  // protect-secrets: every route that can name a .env file
  ["protect-secrets.mjs", "Bash: cat .env", bash("cat .env"), 2],
  ["protect-secrets.mjs", "Bash: hidden after &&", bash("npm test && cat .env"), 2],
  ["protect-secrets.mjs", "Bash: .env.railway", bash("grep DATABASE .env.railway"), 2],
  ["protect-secrets.mjs", "Bash: node -e reading it", bash(`node -e "require('fs').readFileSync('.env')"`), 2],
  ["protect-secrets.mjs", "PowerShell: type .env", ps("Get-Content .env"), 2],
  ["protect-secrets.mjs", "Skill injection: print .env.local", skillCmd("node .claude/scripts/print.mjs .env.local"), 2],
  ["protect-secrets.mjs", "Bash: .env.example is fine", bash("cat .env.example"), 0],
  ["protect-secrets.mjs", "Bash: normal command", bash("npm test"), 0],
  ["protect-secrets.mjs", "Bash: .envrc isn't .env", bash("ls .envrc"), 0],
  ["protect-secrets.mjs", "bad input blocks", "not json", 2],
  // protect-migrations: committed migrations are read-only
  ["protect-migrations.mjs", "Edit a committed migration", edit("db/migrations/001_core.sql"), 2],
  ["protect-migrations.mjs", "Edit it by absolute path", edit(path.join(ROOT, "db", "migrations", "001_core.sql")), 2],
  ["protect-migrations.mjs", "Write a new migration", edit("db/migrations/099_new_thing.sql"), 0],
  ["protect-migrations.mjs", "Edit app code", edit("lib/data/courses.ts"), 0],
  ["protect-migrations.mjs", "bad input blocks", "{", 2],
  // stop-run-tests: never blocks a question to the person; bad input lets Claude stop
  ["stop-run-tests.mjs", "question to the person", { hook_event_name: "Stop", session_id: "hook-test", cwd: ROOT, last_assistant_message: "Shall I go on?" }, 0],
  ["stop-run-tests.mjs", "bad input doesn't trap Claude", "nope", 0],
  // log-event: never blocks
  ["log-event.mjs", "logs a skill use", { hook_event_name: "PreToolUse", tool_name: "Skill", tool_input: { skill: "tech-design" }, session_id: "hook-test", cwd: ROOT }, 0],
  ["log-event.mjs", "bad input is ignored", "nope", 0],
];

let failed = 0;
for (const [file, name, input, expected] of cases) {
  const r = spawnSync(process.execPath, [hook(file)], { input: typeof input === "string" ? input : JSON.stringify(input), env, encoding: "utf8" });
  const ok = r.status === expected;
  if (!ok) failed++;
  console.log(`  ${ok ? "✓" : "✗"} ${file} · ${name} → exit ${r.status}${ok ? "" : ` (expected ${expected}) ${r.stderr.trim().split("\n")[0] ?? ""}`}`);
}
console.log(failed ? `✗ ${failed} of ${cases.length} hook cases failed` : `✓ all ${cases.length} hook cases pass`);
process.exit(failed ? 1 : 0);
