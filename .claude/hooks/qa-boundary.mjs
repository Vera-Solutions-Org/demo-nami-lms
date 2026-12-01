// PreToolUse hook for the qa-tester subagent only (see .claude/agents/qa-tester.md).
// QA tests from the specs, not the code:
//   - Read / Glob / Grep: blocked inside the code folders (app, lib, components, db).
//   - Write / Edit: only under sdd/spec/ (test cases, report, Playwright scripts).
//   - Bash: allow-list only (Playwright test runs, the skills' check scripts). A shell can reach
//     a file in many ways, so allow-listing is safer than trying to block.
// Because the hook lives in the subagent, it ends when the subagent ends: Build is unaffected.
// Plain Node, so it runs the same on macOS and Windows.
import { readFileSync } from "node:fs";
import path from "node:path";

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  process.exit(0);
}

const root = path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
const CODE = ["app", "lib", "components", "db"];
const tool = input.tool_name ?? "";
const ti = input.tool_input ?? {};

const rel = (p) => path.relative(root, path.resolve(root, String(p))).split(path.sep).join("/");
const inCode = (p) => {
  const r = rel(p);
  return CODE.some((dir) => r === dir || r.startsWith(`${dir}/`));
};
const block = (why) => {
  console.error(`QA boundary (.claude/hooks/qa-boundary.mjs): ${why} QA works from the specs in sdd/spec/, not the code.`);
  process.exit(2);
};

if (tool === "Read" && inCode(ti.file_path ?? "")) block(`reading ${rel(ti.file_path)} is not allowed.`);

if (tool === "Glob" || tool === "Grep") {
  const where = ti.path ?? ".";
  const pattern = String(ti.pattern ?? "");
  if (inCode(where)) block(`searching ${rel(where)} is not allowed.`);
  if (tool === "Glob" && CODE.some((d) => pattern.startsWith(`${d}/`) || pattern.startsWith(`./${d}/`))) {
    block(`the pattern ${pattern} looks inside the code.`);
  }
  if (tool === "Grep" && !ti.path) block("searching the whole repo would include the code; pass a path under sdd/.");
  if (tool === "Glob" && !ti.path && pattern.includes("**") && !/^\.?\/?sdd\//.test(pattern)) {
    block(`a recursive pattern from the repo root (${pattern}) would list the code; pass a path under sdd/.`);
  }
}

if (tool === "Write" || tool === "Edit") {
  const r = rel(ti.file_path ?? "");
  if (!r.startsWith("sdd/spec/")) block(`QA may only write under sdd/spec/ (tried ${r}).`);
}

if (tool === "Bash") {
  const cmd = String(ti.command ?? "").trim();
  const ALLOWED = [
    /^npx playwright test(\s+[\w./@:="'-]+)*$/,
    /^npm run test:e2e(\s+--\s+[\w./@:="'-]+(\s+[\w./@:="'-]+)*)?$/,
    /^node \.claude\/skills\/[\w-]+\/scripts\/[\w-]+\.mjs(\s+[\w./-]+)*$/,
  ];
  if (/[;&|`$<>]/.test(cmd) || !ALLOWED.some((re) => re.test(cmd))) {
    block(`the shell command "${cmd.slice(0, 80)}" is not on the QA allow-list (Playwright test runs and skill check scripts only).`);
  }
}

process.exit(0);
