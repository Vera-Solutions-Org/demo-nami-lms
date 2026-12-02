// Shared by the hooks. Plain Node, exec form, so they run the same on Mac and Windows.
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

/** The hook's JSON input. A guard that can't read its input must block (exit 2), never let things through. */
export function readInput(hookName, { failClosed = true } = {}) {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    if (!failClosed) process.exit(0);
    console.error(`${hookName}: couldn't read the hook input, so the action is blocked to be safe.`);
    process.exit(2);
  }
}

export const projectDir = (input) => process.env.CLAUDE_PROJECT_DIR || input?.cwd || process.cwd();

/**
 * Appends one metadata line to .claude/logs/harness.jsonl (git-ignored). Never prompts, file contents,
 * tool output or full commands: they can hold secrets. Logging failures are ignored on purpose.
 */
export function logEvent(input, fields) {
  if (process.env.HOOK_TEST) return; // npm run test:hooks shouldn't fill the real log
  try {
    const dir = path.join(projectDir(input), ".claude", "logs");
    mkdirSync(dir, { recursive: true });
    const line = {
      t: new Date().toISOString(),
      session: input?.session_id ?? null,
      event: input?.hook_event_name ?? null,
      tool: input?.tool_name ?? null,
      ...fields,
    };
    appendFileSync(path.join(dir, "harness.jsonl"), JSON.stringify(line) + "\n");
  } catch {}
}

/** Blocks the action: the message goes to Claude (what, why, what to do instead). */
export function block(input, rule, message) {
  logEvent(input, { decision: "block", rule });
  console.error(message);
  process.exit(2);
}
