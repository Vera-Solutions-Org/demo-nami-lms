// node evals/code-reviewer/score.mjs <run folder>
// Scores saved reviewer reports against expected.json. Per planted case: caught k/n runs (right file, a line
// within 3, a listed rule). Per clean case: runs with a false alarm (any must/should fix finding).
// Findings on planted cases that match nothing expected are listed for a person, not counted either way.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const runDir = path.resolve(process.argv[2] ?? "");
if (!process.argv[2] || !existsSync(runDir)) {
  console.error("Usage: node evals/code-reviewer/score.mjs <run folder>");
  process.exit(2);
}
const expected = JSON.parse(readFileSync(path.join(HERE, "expected.json"), "utf8"));
const NEAR = 3;

/** Findings rows: | # | file:line | Rule | What's wrong | Severity | Fix | */
function findings(text) {
  return text
    .split("\n")
    .filter((l) => /^\|\s*\d+\s*\|/.test(l))
    .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()))
    .map(([, loc = "", rule = "", , severity = ""]) => {
      const m = /`?([^`:\s]+):(\d+)/.exec(loc);
      // Same reading of a severity cell as check-findings.mjs: ignore markup, "must-fix" = "must fix".
      const plain = severity.replace(/[*`_]/g, "").replace(/-/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
      return { file: m?.[1] ?? "", line: Number(m?.[2] ?? 0), rule: /\b([RST]\d+)\b/.exec(rule)?.[1] ?? rule, severity: plain };
    });
}
const matches = (f, target) => f.file === target.file && target.lines.some((l) => Math.abs(l - f.line) <= NEAR) && target.rules.includes(f.rule);
const serious = (f) => f.severity === "must fix" || f.severity === "should fix";

const files = readdirSync(runDir).filter((f) => /^c\d+-r\d+\.md$/.test(f));
const byCase = new Map();
for (const f of files) {
  const id = f.split("-")[0];
  if (!byCase.has(id)) byCase.set(id, []);
  byCase.get(id).push(findings(readFileSync(path.join(runDir, f), "utf8")));
}

const rows = [];
const forPerson = [];
let caughtEvery = 0, caughtOnce = 0, planted = 0, cleanRuns = 0, falseAlarmRuns = 0;
for (const [id, runs] of [...byCase].sort()) {
  const exp = expected[id];
  if (!exp) continue;
  if (exp.kind === "planted") {
    planted++;
    const hits = runs.filter((fs) => fs.some((f) => matches(f, exp))).length;
    if (hits === runs.length) caughtEvery++;
    if (hits > 0) caughtOnce++;
    rows.push(`| ${id} | planted ${exp.rules.join("/")} | caught ${hits}/${runs.length} | ${exp.what} |`);
    runs.forEach((fs, i) => {
      for (const f of fs.filter(serious)) {
        const known = matches(f, exp) || (exp.also ?? []).some((a) => matches(f, a));
        if (!known) forPerson.push(`${id} run ${i + 1}: ${f.file}:${f.line} ${f.rule} (${f.severity})`);
      }
    });
  } else {
    const alarms = runs.filter((fs) => fs.some(serious)).length;
    cleanRuns += runs.length;
    falseAlarmRuns += alarms;
    rows.push(`| ${id} | clean | false alarm ${alarms}/${runs.length} | ${exp.what} |`);
  }
}

const out = [
  `# Reviewer eval: ${path.basename(runDir)}`,
  "",
  "| Case | Kind | Result | What |",
  "|---|---|---|---|",
  ...rows,
  "",
  `**Planted bugs caught every time:** ${caughtEvery}/${planted} · **caught at least once:** ${caughtOnce}/${planted} · **clean runs with a false alarm:** ${falseAlarmRuns}/${cleanRuns}`,
  "",
  "**Unplanted findings on planted cases (a person decides if they're real):**",
  ...(forPerson.length ? forPerson.map((l) => `- ${l}`) : ["- none"]),
  "",
  "9 cases is a smoke alarm, not proof: with 3 runs per case the noise is about ±20 points. Run the unchanged reviewer twice before trusting a difference.",
].join("\n");
writeFileSync(path.join(runDir, "summary.md"), out + "\n");
console.log(out);
