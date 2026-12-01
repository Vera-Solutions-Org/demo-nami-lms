// Checks test-case.md against the team's format (sdd/steering/example-test-cases.md):
// every case has all fields, and every acceptance criterion has a positive and a negative case.
// Usage: node .claude/skills/write-test-cases/scripts/check-test-cases.mjs sdd/spec/<feature> [test-case-file]
// The optional second argument lets the evals check a file somewhere else.
import { readFile } from "node:fs/promises";
import path from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("Usage: check-test-cases.mjs sdd/spec/<feature> [test-case-file]");
  process.exit(2);
}
const casesFile = process.argv[3] ?? path.join(dir, "test-case.md");
const text = await readFile(casesFile, "utf8").catch(() => null);
if (!text) {
  console.log(`✗ ${casesFile} not found`);
  process.exit(1);
}
const acText = await readFile(path.join(dir, "mockups", "acceptance-criteria.md"), "utf8").catch(() => "");
const criteria = [...new Set([...acText.matchAll(/^###\s+(AC-\d+)/gm)].map((m) => m[1]))];

const FIELDS = ["Criterion", "Type", "Persona", "Given", "Steps", "Expected"];
const errors = [];
const byCriterion = new Map();
const cases = text.split(/^###\s+/m).slice(1).filter((c) => /^TC-/.test(c));

for (const c of cases) {
  const id = c.match(/^(TC-[\w-]+)/)?.[1];
  for (const f of FIELDS) if (!new RegExp(`^- \\*\\*${f}:\\*\\*`, "m").test(c)) errors.push(`${id}: missing **${f}:**`);
  const type = c.match(/^- \*\*Type:\*\*\s*(\w+)/m)?.[1]?.toLowerCase();
  if (type && !["positive", "negative"].includes(type)) errors.push(`${id}: Type must be positive or negative (got ${type})`);
  if (!/^\s+1\.\s+\S/m.test(c)) errors.push(`${id}: Steps must be a numbered list`);
  for (const m of (c.match(/^- \*\*Criterion:\*\*(.*)$/m)?.[1] ?? "").matchAll(/AC-[\w-]+/g)) {
    const entry = byCriterion.get(m[0]) ?? new Set();
    if (type) entry.add(type);
    byCriterion.set(m[0], entry);
  }
}

if (cases.length === 0) errors.push("no test cases found (expected ### TC-…)");
for (const ac of criteria) {
  const types = byCriterion.get(ac);
  if (!types) errors.push(`${ac}: no test case`);
  else {
    if (!types.has("positive")) errors.push(`${ac}: no positive case`);
    if (!types.has("negative")) errors.push(`${ac}: no negative case`);
  }
}

console.log(`Cases: ${cases.length} · Criteria: ${criteria.length || "(no acceptance-criteria.md found)"}`);
if (errors.length) {
  errors.forEach((e) => console.log(`✗ ${e}`));
  process.exit(1);
}
console.log("✓ Format and coverage OK.");
