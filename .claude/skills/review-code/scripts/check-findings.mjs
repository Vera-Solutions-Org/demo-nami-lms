// node .claude/skills/review-code/scripts/check-findings.mjs <feature> [--report <file>] [--diff <file>]
// The verify step between the reviewer and the person: keeps a finding only if it cites a rule that exists in
// REVIEW.md and a line this diff added or changed. Everything else is dropped, with the reason, on one line.
// Defaults: report = specs/<feature>/review.md, diff = .claude/tmp/review-<feature>.diff
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const args = process.argv.slice(2);
const feature = args[0];
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
if (!feature || !/^[a-z0-9-]+$/.test(feature)) {
  console.error("Usage: check-findings.mjs <feature> [--report <file>] [--diff <file>]");
  process.exit(2);
}
const reportPath = path.resolve(ROOT, opt("--report", `specs/${feature}/review.md`));
const diffPath = path.resolve(ROOT, opt("--diff", `.claude/tmp/review-${feature}.diff`));
for (const p of [reportPath, diffPath, path.join(ROOT, "REVIEW.md")]) {
  if (!existsSync(p)) {
    console.log(`✗ ${path.relative(ROOT, p)} is missing`);
    process.exit(1);
  }
}
const report = readFileSync(reportPath, "utf8").replace(/\r\n/g, "\n");

// Rule IDs from the REVIEW.md rules table (R1, S1, T1–T6 …).
const ruleIds = new Set();
for (const m of readFileSync(path.join(ROOT, "REVIEW.md"), "utf8").matchAll(/^\| *([RST]\d+)(?:[–-]([RST]?)(\d+))? *\|/gm)) {
  if (m[3]) {
    const prefix = m[1][0];
    for (let n = Number(m[1].slice(1)); n <= Number(m[3]); n++) ruleIds.add(`${prefix}${n}`);
  } else ruleIds.add(m[1]);
}

// Lines each file gained or changed in the new version, from the unified diff.
const changed = new Map();
let file = null;
let line = 0;
for (const l of readFileSync(diffPath, "utf8").split("\n")) {
  if (l.startsWith("+++ ")) {
    file = l.slice(4).replace(/^b\//, "").trim();
    if (!changed.has(file)) changed.set(file, new Set());
  } else if (l.startsWith("@@")) {
    line = Number(/\+(\d+)/.exec(l)?.[1] ?? 0);
  } else if (file && l.startsWith("+")) {
    changed.get(file).add(line++);
  } else if (file && l.startsWith(" ")) {
    line++;
  }
}

if (!/\*\*Verdict:\*\*/.test(report)) {
  console.log("✗ the report has no **Verdict:** line: the reviewer didn't use the REVIEW.md format. Rerun it.");
  process.exit(1);
}

// Findings table rows: | # | file:line | Rule | What's wrong | Severity | Fix |
const rows = report.split("\n").filter((l) => /^\|\s*\d+\s*\|/.test(l)).map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
const kept = [];
const dropped = [];
const NEAR = 2; // reviewers sometimes count a line or two off
// Reviewers decorate cells ("**must fix**", "`R2`", "must-fix"); compare the words, not the markup.
const plain = (s) => s.replace(/[*`_]/g, "").replace(/-/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
for (const row of rows) {
  const [n, loc = "", rule = "", , rawSeverity = ""] = row;
  const severity = plain(rawSeverity);
  const m = /`?([^`:\s]+):(\d+)`?/.exec(loc);
  const ruleId = (/\b([RST]\d+)\b/.exec(rule) ?? [])[1];
  const why = [];
  if (!m) why.push("no file:line");
  else {
    const lines = changed.get(m[1]);
    const ln = Number(m[2]);
    if (!lines) why.push(`${m[1]} isn't in this diff`);
    else if (![...lines].some((x) => Math.abs(x - ln) <= NEAR)) why.push(`${m[1]}:${ln} isn't a line this diff added or changed (pre-existing code)`);
  }
  if (!ruleId || !ruleIds.has(ruleId)) why.push(`rule "${rule}" isn't in REVIEW.md`);
  if (!/^(must fix|should fix|nit)$/.test(severity)) why.push(`severity "${rawSeverity}" isn't must fix / should fix / nit`);
  (why.length ? dropped : kept).push({ n, loc, ruleId, severity, why });
}
const nits = kept.filter((f) => f.severity === "nit");
for (const extra of nits.slice(3)) {
  kept.splice(kept.indexOf(extra), 1);
  dropped.push({ ...extra, why: ["over the 3-nit cap"] });
}

console.log(`check-findings · ${path.relative(ROOT, reportPath).split(path.sep).join("/")}`);
for (const f of kept) console.log(`  ✓ #${f.n} ${f.loc} · ${f.ruleId} · ${f.severity}`);
for (const f of dropped) console.log(`  ✗ #${f.n} ${f.loc || "(no location)"}: ${f.why.join("; ")}`);
console.log(`Kept ${kept.length} · Dropped ${dropped.length}${dropped.length ? ` (${[...new Set(dropped.flatMap((f) => f.why.map((w) => w.replace(/^.*(isn't in this diff|pre-existing code|isn't in REVIEW\.md|cap|no file:line|severity).*$/, "$1"))))].join(", ")})` : ""}`);
