// node .claude/skills/review-code/scripts/collect-diff.mjs <feature> [base=main]
// Writes the committed diff of this branch against <base> to .claude/tmp/review-<feature>.diff for the reviewer,
// and prints what a person needs first: the range, the changed files, and which existing tests changed.
import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const [feature, base = "main"] = process.argv.slice(2);
if (!feature || !/^[a-z0-9-]+$/.test(feature) || !/^[\w./-]+$/.test(base)) {
  console.error("Usage: collect-diff.mjs <feature> [base=main]");
  process.exit(2);
}
const git = (...args) => {
  const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${r.stderr.trim()}`);
  return r.stdout;
};

let from;
try {
  from = git("merge-base", "HEAD", base).trim();
} catch {
  console.error(`Can't find the base "${base}". Pass the branch the feature started from: /review-code ${feature} <base>.`);
  process.exit(1);
}
const head = git("rev-parse", "--short", "HEAD").trim();
// Spec documents and the lockfile aren't code to review.
const scope = ["--", ".", ":(exclude)specs/**", ":(exclude)package-lock.json"];
const diff = git("diff", "--find-renames", from, "HEAD", ...scope);
if (!diff.trim()) {
  console.log(`No committed changes between ${base} (${from.slice(0, 7)}) and HEAD (${head}). Nothing to review.`);
  process.exit(0);
}
const out = path.join(ROOT, ".claude", "tmp", `review-${feature}.diff`);
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, diff);

const status = git("diff", "--name-status", "--find-renames", from, "HEAD", ...scope).trim().split("\n");
const numstat = new Map(git("diff", "--numstat", from, "HEAD", ...scope).trim().split("\n").map((l) => {
  const [a, d, f] = l.split("\t");
  return [f, `+${a} -${d}`];
}));
const isTest = (f) => /\.test\.ts$|^e2e\//.test(f);
const changedTests = status.filter((l) => /^[MDR]/.test(l) && isTest(l.split("\t").at(-1)));
const dirty = git("status", "--porcelain", "--untracked-files=no").trim();

console.log(`Range: ${base} (${from.slice(0, 7)}) → HEAD (${head})`);
console.log(`Diff for the reviewer: ${path.relative(ROOT, out).split(path.sep).join("/")}`);
console.log(`Changed files (${status.length}):`);
for (const l of status) {
  const f = l.split("\t").at(-1);
  console.log(`  ${l.split("\t")[0].padEnd(4)} ${f}  ${numstat.get(f) ?? ""}`);
}
console.log(`Existing tests changed or deleted: ${changedTests.length ? changedTests.map((l) => l.replace("\t", " ")).join(", ") : "none"}`);
if (dirty) console.log("Note: there are uncommitted changes; they are NOT in this review. Commit them first to include them.");
