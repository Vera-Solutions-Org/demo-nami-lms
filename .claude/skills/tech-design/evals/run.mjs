// node .claude/skills/tech-design/evals/run.mjs [--runs 3] [--cases g01,g03] [--model <id>] [--label <name>] [--keep]
// Runs /tech-design headless on each case, then scores the run (score.mjs).
// Each run gets its own throwaway git worktree of HEAD with the case's one-pager and acceptance criteria in
// specs/<feature>/, so the skill sees the real steering, agents and code, and your working copy is never touched.
// Each run is a fresh `claude -p` session: no prompts, a spend cap. Needs Claude Code v2.1.331 or later.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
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

let cases = readdirSync(path.join(HERE, "cases")).filter((c) => /^g\d+$/.test(c)).sort();
if (opt("--cases", null)) cases = cases.filter((c) => opt("--cases").split(",").includes(c));

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const outDir = path.join(HERE, "runs", `${stamp}-${label}`);
mkdirSync(outDir, { recursive: true });
const git = (cwd, ...a) => spawnSync("git", a, { cwd, encoding: "utf8" });

// Tools the skill needs, as separate values. The project's settings.json still applies inside the worktree
// (its deny rules keep every skill's evals/**/expected.json out of reach, so the skill can't read the answers).
const tools = [
  "Read", "Glob", "Grep", "Write", "Edit", "Agent", "Task",
  "Bash(node .claude/scripts/print.mjs *)",
  "Bash(node .claude/skills/tech-design/scripts/check-tech-design.mjs *)",
  "Bash(git log *)",
];

console.log(`/tech-design gap eval → ${path.relative(ROOT, outDir)} · cases ${cases.join(", ")} · ${runs} run(s) each${model ? ` · model ${model}` : ""}`);
for (const c of cases) {
  const feature = expected[c].feature;
  for (let n = 1; n <= runs; n++) {
    const wt = path.join(mkdtempSync(path.join(os.tmpdir(), "td-eval-")), "repo");
    const runOut = path.join(outDir, `${c}-r${n}`);
    mkdirSync(runOut, { recursive: true });
    try {
      const add = git(ROOT, "worktree", "add", "--detach", wt, "HEAD");
      if (add.status !== 0) throw new Error(`git worktree add failed: ${add.stderr.trim()}`);
      // Share node_modules so hooks and scripts behave as in the real repo ("junction" needs no admin on Windows).
      if (existsSync(path.join(ROOT, "node_modules"))) symlinkSync(path.join(ROOT, "node_modules"), path.join(wt, "node_modules"), "junction");
      const spec = path.join(wt, "specs", feature);
      mkdirSync(spec, { recursive: true });
      for (const f of ["one-pager.md", "acceptance-criteria.md"]) cpSync(path.join(HERE, "cases", c, f), path.join(spec, f));
      // The skill must not find any fixtures or answers: remove every skill's evals/ from the worktree.
      for (const s of readdirSync(path.join(wt, ".claude", "skills"))) rmSync(path.join(wt, ".claude", "skills", s, "evals"), { recursive: true, force: true });

      const cli = ["-p", `/tech-design ${feature}`, "--permission-mode", "dontAsk", "--allowedTools", ...tools, "--max-budget-usd", "3", "--output-format", "text"];
      if (model) cli.push("--model", model);
      const opts = { cwd: wt, encoding: "utf8", timeout: 1_200_000, maxBuffer: 16 * 1024 * 1024 };
      let r = spawnSync("claude", cli, opts);
      if (r.error?.code === "ENOENT" && process.platform === "win32") r = spawnSync("claude", cli, { ...opts, shell: true });
      writeFileSync(path.join(runOut, "transcript.txt"), r.status === 0 ? r.stdout : `RUN FAILED (exit ${r.status})\n${r.error?.message ?? ""}\n${r.stderr ?? ""}\n${r.stdout ?? ""}`);
      for (const f of ["tech-design.md", "state.md"]) if (existsSync(path.join(spec, f))) cpSync(path.join(spec, f), path.join(runOut, f));
      console.log(`  ${c} run ${n}: ${r.status === 0 ? "saved" : `failed (exit ${r.status})`}`);
    } catch (e) {
      writeFileSync(path.join(runOut, "transcript.txt"), `RUN FAILED\n${e.message}`);
      console.log(`  ${c} run ${n}: failed (${e.message})`);
    } finally {
      if (!args.includes("--keep")) {
        git(ROOT, "worktree", "remove", "--force", wt);
        rmSync(path.dirname(wt), { recursive: true, force: true });
      } else console.log(`    kept: ${wt}`);
    }
  }
}
git(ROOT, "worktree", "prune");
spawnSync(process.execPath, [path.join(HERE, "score.mjs"), outDir], { stdio: "inherit" });
