// node .claude/skills/review-code/evals/run.mjs [--runs 3] [--cases c01,c04] [--all] [--model <id>] [--label <name>]
// Runs the code-reviewer subagent headless on each case's diff, saves every report, then scores the run.
// Hidden cases are skipped unless --all (keep them aside while tuning; check a change against them at the end).
// Each run is a fresh `claude -p` session: read-only tools, no prompts, a spend cap.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..", "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const runs = Number(opt("--runs", 3));
const model = opt("--model", null);
const label = opt("--label", model ? model.replace(/[^\w.-]/g, "_") : "baseline");
const expected = JSON.parse(readFileSync(path.join(HERE, "expected.json"), "utf8"));

let cases = readdirSync(path.join(HERE, "cases")).filter((c) => /^c\d+$/.test(c)).sort();
if (opt("--cases", null)) cases = cases.filter((c) => opt("--cases").split(",").includes(c));
else if (!args.includes("--all")) cases = cases.filter((c) => !expected[c]?.hidden);

const review = readFileSync(path.join(ROOT, "REVIEW.md"), "utf8");
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const outDir = path.join(HERE, "runs", `${stamp}-${label}`);
mkdirSync(outDir, { recursive: true });

const task = (c) => `Review this diff. It's an eval case, so there is no spec for it: skip rules S1 and S2, and don't look for specs/ files.
The diff is in ${path.posix.join(".claude/skills/review-code/evals/cases", c, "diff.patch")} (a unified diff against the current code; line numbers are in the new version).
Your rubric, REVIEW.md, in full:

${review}`;

console.log(`Reviewer eval → ${path.relative(ROOT, outDir)} · cases ${cases.join(", ")} · ${runs} run(s) each${model ? ` · model ${model}` : ""}`);
for (const c of cases) {
  for (let n = 1; n <= runs; n++) {
    // The prompt goes in on stdin, not as an argument: REVIEW.md holds | < > and quotes that a Windows
    // shell would mangle. The native installer's claude is a real executable, so no shell is needed;
    // an npm install on Windows is claude.cmd, which only a shell can start (the arguments are plain words).
    const cli = ["-p", "--agent", "code-reviewer", "--permission-mode", "dontAsk", "--allowedTools", "Read", "Glob", "Grep", "--max-budget-usd", "2", "--output-format", "text"];
    if (model) cli.push("--model", model);
    const opts = { cwd: ROOT, input: task(c), encoding: "utf8", timeout: 600_000, maxBuffer: 16 * 1024 * 1024 };
    let r = spawnSync("claude", cli, opts);
    if (r.error?.code === "ENOENT" && process.platform === "win32") r = spawnSync("claude", cli, { ...opts, shell: true });
    const file = path.join(outDir, `${c}-r${n}.md`);
    writeFileSync(file, r.status === 0 ? r.stdout : `RUN FAILED (exit ${r.status})\n${r.error?.message ?? ""}\n${r.stderr ?? ""}`);
    console.log(`  ${c} run ${n}: ${r.status === 0 ? "saved" : `failed (exit ${r.status})`}`);
  }
}
if (existsSync(outDir)) spawnSync(process.execPath, [path.join(HERE, "score.mjs"), outDir], { stdio: "inherit" });
