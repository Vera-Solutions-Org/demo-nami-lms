// Checks that a feature's design traces end to end:
//   needs (one-pager.md) → screens (mockups/*.html <meta name="traces">) and
//   flow steps (mockups/flows.md) → acceptance criteria (mockups/acceptance-criteria.md).
// Usage: node .claude/skills/design-screens/scripts/check-traceability.mjs sdd/spec/<feature>
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("Usage: check-traceability.mjs sdd/spec/<feature>");
  process.exit(2);
}
const read = (p) => readFile(path.join(dir, p), "utf8").catch(() => null);
const errors = [];
const warnings = [];

// Needs from the one-pager: "**N1**" bullets.
const onePager = await read("one-pager.md");
if (!onePager) errors.push("one-pager.md not found");
const needs = new Set([...(onePager ?? "").matchAll(/\*\*(N\d+)\*\*/g)].map((m) => m[1]));
if (onePager && needs.size === 0) errors.push("one-pager.md has no needs (expected **N1**, **N2**…)");

// Screens: every mockup declares the needs it serves.
const files = (await readdir(path.join(dir, "mockups")).catch(() => [])).filter((f) => f.endsWith(".html"));
if (files.length === 0) errors.push("no mockups/*.html found");
const covered = new Set();
for (const f of files) {
  const html = await read(path.join("mockups", f));
  const meta = html.match(/<meta\s+name=["']traces["']\s+content=["']([^"']*)["']/i);
  if (!meta) { errors.push(`${f}: no <meta name="traces" content="N1 …">`); continue; }
  for (const id of meta[1].split(/[\s,]+/).filter(Boolean)) {
    if (!needs.has(id)) errors.push(`${f}: traces ${id}, which is not a need in the one-pager`);
    covered.add(id);
  }
}
for (const n of needs) if (!covered.has(n)) errors.push(`need ${n} has no screen`);

// Flow steps and acceptance criteria.
const flows = await read("mockups/flows.md");
if (!flows) errors.push("mockups/flows.md not found");
const steps = new Set([...(flows ?? "").matchAll(/\b(F\d+)\b/g)].map((m) => m[1]));
const ac = await read("mockups/acceptance-criteria.md");
if (!ac) errors.push("mockups/acceptance-criteria.md not found");
const criteria = (ac ?? "").split(/^###\s+/m).slice(1);
if (ac && criteria.length === 0) errors.push("acceptance-criteria.md has no criteria (expected ### AC-1: …)");
const stepsUsed = new Set();
for (const c of criteria) {
  const id = c.match(/^(AC-\d+)/)?.[1] ?? c.split("\n")[0].slice(0, 30);
  const flowRefs = [...(c.match(/^Flow:\s*(.+)$/m)?.[1] ?? "").matchAll(/F\d+/g)].map((m) => m[0]);
  if (flowRefs.length === 0) errors.push(`${id}: no "Flow: F…" line`);
  for (const s of flowRefs) {
    if (!steps.has(s)) errors.push(`${id}: refers to ${s}, which is not in flows.md`);
    stepsUsed.add(s);
  }
  if (!/\bGiven\b/.test(c) || !/\bWhen\b/.test(c) || !/\bThen\b/.test(c)) errors.push(`${id}: missing Given/When/Then`);
}
for (const s of steps) if (!stepsUsed.has(s)) warnings.push(`flow step ${s} has no acceptance criterion`);

console.log(`Needs: ${needs.size} · Screens: ${files.length} · Flow steps: ${steps.size} · Criteria: ${criteria.length}`);
warnings.forEach((w) => console.log(`! ${w}`));
if (errors.length) {
  errors.forEach((e) => console.log(`✗ ${e}`));
  process.exit(1);
}
console.log("✓ Everything traces.");
