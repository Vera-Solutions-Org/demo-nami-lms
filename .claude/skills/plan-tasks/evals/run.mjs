// node .claude/skills/plan-tasks/evals/run.mjs [--runs 3] [--cases p01,p02] [--model <id>] [--label <name>]
// Runs /plan-tasks headless on each case and scores the result. Each run gets its own throwaway git worktree of
// the last commit (so it never touches your working copy), with the case's approved spec copied into specs/<feature>/.
// Every skill's evals/ folder is removed from the worktree first, so the skill can't find the fixtures or the answers.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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

let cases = readdirSync(path.join(HERE, "cases")).filter((c) => /^p\d+$/.test(c) && expected[c]).sort();
if (opt("--cases", null)) cases = cases.filter((c) => opt("--cases").split(",").includes(c));

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const outDir = path.join(HERE, "runs", `${stamp}-${label}`);
mkdirSync(outDir, { recursive: true });

const git = (...a) => spawnSync("git", a, { cwd: ROOT, encoding: "utf8" });
const head = git("rev-parse", "--short", "HEAD").stdout.trim();
if (git("status", "--porcelain", "--", ".claude", "steering").stdout.trim()) {
  console.log("Note: .claude/ or steering/ has uncommitted changes. Runs use the last commit, so commit first to test them.");
}

console.log(`/plan-tasks eval → ${path.relative(ROOT, outDir)} · commit ${head} · cases ${cases.join(", ")} · ${runs} run(s) each${model ? ` · model ${model}` : ""}`);
for (const c of cases) {
  const feature = expected[c].feature;
  for (let n = 1; n <= runs; n++) {
    const wt = path.join(os.tmpdir(), `plan-tasks-eval-${stamp}-${c}-r${n}`);
    const added = git("worktree", "add", "--detach", wt, "HEAD");
    if (added.status !== 0) {
      console.log(`  ${c} run ${n}: couldn't create a worktree: ${added.stderr.trim()}`);
      continue;
    }
    const save = path.join(outDir, `${c}-r${n}`);
    mkdirSync(save, { recursive: true });
    try {
      for (const s of readdirSync(path.join(wt, ".claude", "skills"))) rmSync(path.join(wt, ".claude", "skills", s, "evals"), { recursive: true, force: true });
      const specs = path.join(wt, "specs", feature);
      mkdirSync(specs, { recursive: true });
      for (const f of readdirSync(path.join(HERE, "cases", c))) cpSync(path.join(HERE, "cases", c, f), path.join(specs, f));

      // The native installer's claude is a real executable, so no shell is needed; an npm install on Windows is
      // claude.cmd, which only a shell can start. Through cmd, arguments with spaces or ( ) * must be quoted.
      const cli = [
        "-p", `/plan-tasks ${feature}`,
        "--permission-mode", "dontAsk",
        "--allowedTools", "Read", "Glob", "Grep", "Write", "Edit", "Agent", "Bash(node .claude/skills/plan-tasks/scripts/check-tasks.mjs *)",
        "--max-budget-usd", "3",
        "--output-format", "text",
      ];
      if (model) cli.push("--model", model);
      const opts = { cwd: wt, encoding: "utf8", timeout: 900_000, maxBuffer: 16 * 1024 * 1024 };
      let r = spawnSync("claude", cli, opts);
      if (r.error?.code === "ENOENT" && process.platform === "win32") {
        const quoted = cli.map((a) => (/[\s()*&|<>^]/.test(a) ? `"${a}"` : a));
        r = spawnSync("claude", quoted, { ...opts, shell: true });
      }

      writeFileSync(path.join(save, "session.txt"), r.status === 0 ? r.stdout : `RUN FAILED (exit ${r.status})\n${r.error?.message ?? ""}\n${r.stderr ?? ""}\n${r.stdout ?? ""}`);
      for (const f of ["tasks.md", "state.md"]) if (existsSync(path.join(specs, f))) cpSync(path.join(specs, f), path.join(save, f));
      console.log(`  ${c} run ${n}: ${r.status === 0 ? "saved" : `failed (exit ${r.status})`}${existsSync(path.join(save, "tasks.md")) ? "" : " · no tasks.md"}`);
    } finally {
      git("worktree", "remove", "--force", wt);
    }
  }
}
git("worktree", "prune");
spawnSync(process.execPath, [path.join(HERE, "score.mjs"), outDir], { stdio: "inherit" });
