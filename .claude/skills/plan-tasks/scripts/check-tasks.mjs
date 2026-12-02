// node .claude/skills/plan-tasks/scripts/check-tasks.mjs <feature> [--final]
// Checks specs/<feature>/tasks.md: format, AC coverage, no copied AC text, no paths or code names in task blocks.
// --final also requires the reader-test line at the top.
import { LINE_REF, PLACEHOLDER, READER_TEST, featureArg, findVague, parseACs, parseRuleIds, read, reporter, section, tableRows } from "../../../scripts/lib.mjs";

const feature = featureArg("node .claude/skills/plan-tasks/scripts/check-tasks.mjs <feature> [--final]");
const final = process.argv.includes("--final");
const file = `specs/${feature}/tasks.md`;
const r = reporter(`check-tasks · ${file}`);

const doc = read(file);
if (!doc) {
  r.fail(`${file} doesn't exist yet. Write it from the template first.`);
  r.done();
}
const acDoc = read(`specs/${feature}/acceptance-criteria.md`);
if (!acDoc) r.fail(`specs/${feature}/acceptance-criteria.md is missing, so coverage can't be checked`);
const acs = parseACs(acDoc ?? "");
if (acDoc && !acs.length) r.fail(`no acceptance criteria found in specs/${feature}/acceptance-criteria.md: each needs a heading like "### AC-1 · <title>"`);
const live = acs.filter((a) => !a.withdrawn);

// 1. Plan table and task blocks match.
const plan = tableRows(section(doc, "Plan at a glance"));
const planIds = plan.map((row) => row[0]).filter((id) => /^T\d+$/.test(id));
r.check(planIds.length > 0, `plan table lists ${planIds.length} task(s)`, `no tasks in the "## Plan at a glance" table (first column T1, T2, …)`);
const blocks = [...doc.matchAll(/^### (T\d+) · (.+)$/gm)].map((m, i, all) => ({
  id: m[1],
  title: m[2],
  body: doc.slice(m.index + m[0].length, all[i + 1]?.index ?? doc.length),
}));
const blockIds = blocks.map((b) => b.id);
const noBlock = planIds.filter((id) => !blockIds.includes(id));
const notInPlan = blockIds.filter((id) => !planIds.includes(id));
r.check(!noBlock.length && !notInPlan.length, "every planned task has a block, and every block is in the plan", `mismatch: in plan without a block: ${noBlock.join(", ") || "none"}; block not in plan: ${notInPlan.join(", ") || "none"}`);

// 2. Each block has its fields and one checkbox.
for (const b of blocks) {
  const missing = ["**What changes**", "**Works when:**", "**Reviewer checks:**"].filter((f) => !b.body.includes(f));
  const boxes = (b.body.match(/^- \[( |x)\] done\s*$/gm) ?? []).length;
  if (missing.length) r.fail(`${b.id}: missing ${missing.join(", ")}`);
  if (boxes !== 1) r.fail(`${b.id}: needs exactly one "- [ ] done" checkbox (found ${boxes})`);
  if (/^- \[x\] done/m.test(b.body) && !process.argv.includes("--allow-done")) r.fail(`${b.id}: is ticked, but only /build-feature ticks a task (after its tests pass)`);
  // 3. Readable by a person: layers and visible effects, no paths or code names (the build step finds the files).
  const codey = b.body.match(/`[^`]+`|\b(?:app|lib|components|db|e2e|specs|steering)\/[\w./[\]-]+|\b[\w-]+\.(?:tsx?|mjs|sql)\b/g);
  if (codey) r.fail(`${b.id}: file paths or code names in the task block (${[...new Set(codey)].slice(0, 3).join(", ")}). Name the layer and the visible effect instead`);
}
if (blocks.length) r.ok(`${blocks.length} task block(s) checked for fields, checkbox and plain wording`);

// 4. Coverage: every live AC has a task; every cited AC exists.
const covers = new Map(plan.map((row) => [row[0], row[2] ?? ""]));
const covered = new Set([...covers.values()].flatMap((c) => c.match(/AC-\d+/g) ?? []));
const uncovered = live.filter((a) => !covered.has(a.id)).map((a) => `${a.id} · ${a.title}`);
r.check(!uncovered.length, `all ${live.length} acceptance criteria are covered by a task`, `not covered by any task: ${uncovered.join("; ")}`);
const known = new Set(live.map((a) => a.id));
const unknown = [...new Set(doc.match(/\bAC-\d+\b/g) ?? [])].filter((id) => !known.has(id));
r.check(!unknown.length, "every cited AC exists", `cited ACs that don't exist (or are withdrawn): ${unknown.join(", ")}`);
const ruleIds = new Set(parseRuleIds(read("steering/coding-rules.md") ?? ""));
const badRules = [...new Set(doc.match(/\bR\d+\b/g) ?? [])].filter((id) => !ruleIds.has(id));
r.check(!badRules.length, "cited coding rules exist", `cited rules not in steering/coding-rules.md: ${badRules.join(", ")}`);

// 5. One owner per fact: AC text lives in acceptance-criteria.md only.
const copied = doc.split("\n").filter((l) => /^\s*(?:[-*]\s*)?(?:\*\*)?(Given|When|Then)\b/.test(l));
r.check(!copied.length, "no Given/When/Then text copied in", `Given/When/Then lines copied from the ACs (cite the AC ID and title instead): ${copied.length}`);

// 6. Size and wording.
if (planIds.length > 10) r.warn(`${planIds.length} tasks: over ~10. Ask the person whether to split the feature (never merge tasks to fit)`);
const header = doc.match(/^> (\d+) tasks?/m);
if (header && Number(header[1]) !== planIds.length) r.warn(`header says ${header[1]} tasks, the plan lists ${planIds.length}`);
const lineRefs = doc.match(LINE_REF) ?? [];
r.check(!lineRefs.length, "no line-number references", `line references: ${lineRefs.join(", ")}`);
const vague = findVague(doc);
r.check(!vague.length, "no vague words", `vague words: ${vague.join(", ")}. Say what exactly`);
// The reader-test line keeps its placeholder until the doc-reader pass; --final checks it below.
const placeholders = doc.replace(/^> Reader test:.*$/m, "").match(PLACEHOLDER) ?? [];
r.check(!placeholders.length, "no template placeholders left", `template placeholders still in the doc: ${[...new Set(placeholders)].slice(0, 3).join(", ")}`);
if (final) r.check(READER_TEST.test(doc), "reader-test line on top", `no "> Reader test: <n>/<n> …" line with real numbers under the title: run the doc-reader pass and record it`);

r.done();
