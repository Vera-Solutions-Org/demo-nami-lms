// Checks that every acceptance criterion is covered by at least one task.
// Usage: node .claude/skills/plan-build/scripts/check-coverage.mjs sdd/spec/<feature>
import { readFile } from "node:fs/promises";
import path from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("Usage: check-coverage.mjs sdd/spec/<feature>");
  process.exit(2);
}
const read = (p) => readFile(path.join(dir, p), "utf8").catch(() => null);

const ac = await read("mockups/acceptance-criteria.md");
const tasks = await read("task.md");
if (!ac || !tasks) {
  console.log(`✗ Missing ${!ac ? "mockups/acceptance-criteria.md" : "task.md"}`);
  process.exit(1);
}

const criteria = [...new Set([...ac.matchAll(/^###\s+(AC-\d+)/gm)].map((m) => m[1]))];
const taskBlocks = tasks.split(/^##\s+/m).slice(1);
const covered = new Map();
for (const block of taskBlocks) {
  const id = block.match(/^(T\d+)/)?.[1] ?? "?";
  const line = block.match(/^- \*\*Covers:\*\*(.*)$/m)?.[1] ?? "";
  for (const m of line.matchAll(/AC-\d+/g)) covered.set(m[0], [...(covered.get(m[0]) ?? []), id]);
}

const missing = criteria.filter((c) => !covered.has(c));
const unknown = [...covered.keys()].filter((c) => !criteria.includes(c));
console.log(`Criteria: ${criteria.length} · Tasks: ${taskBlocks.length}`);
for (const c of criteria) console.log(`  ${c} → ${covered.get(c)?.join(", ") ?? "—"}`);
unknown.forEach((c) => console.log(`✗ task.md covers ${c}, which is not in acceptance-criteria.md`));
missing.forEach((c) => console.log(`✗ ${c} is not covered by any task`));
if (missing.length || unknown.length || criteria.length === 0) process.exit(1);
console.log("✓ Every criterion is covered.");
