// PreToolUse (Edit|Write|MultiEdit): never edit a migration that is already committed (R12).
// Committed stands in for "applied": it may already have run on a database, and it won't run again.
// Edits made through the shell skip this hook; the reviewer's R12 check is the backstop (add CI when the repo has it).
import { spawnSync } from "node:child_process";
import path from "node:path";
import { block, projectDir, readInput } from "./lib.mjs";

const input = readInput("protect-migrations");
const root = projectDir(input);
const file = String(input.tool_input?.file_path ?? "");
if (!file) process.exit(0);
const rel = path.relative(root, path.resolve(input.cwd ?? root, file)).split(path.sep).join("/");

if (/^db\/migrations\/[^/]+\.sql$/.test(rel)) {
  const committed = spawnSync("git", ["cat-file", "-e", `HEAD:${rel}`], { cwd: root }).status === 0;
  if (committed) {
    block(
      input,
      "R12",
      `Blocked by .claude/hooks/protect-migrations.mjs: ${rel} is already committed, so it may have run on a database ` +
        "and won't run again if changed (R12). Add the next numbered migration file instead.",
    );
  }
}
process.exit(0);
