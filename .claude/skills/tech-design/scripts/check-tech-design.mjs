// node .claude/skills/tech-design/scripts/check-tech-design.mjs <feature> [--final]
// Checks specs/<feature>/tech-design.md against the agreed format (steering/conventions.md, /tech-design template).
// --final also requires the reader-test line at the top (added after the doc-reader pass).
import { existsSync } from "node:fs";
import { LINE_REF, PLACEHOLDER, READER_TEST, abs, featureArg, findVague, parseACs, parseRuleIds, read, reporter, section, splitAppendix, tableRows } from "../../../scripts/lib.mjs";

const feature = featureArg("node .claude/skills/tech-design/scripts/check-tech-design.mjs <feature> [--final]");
const final = process.argv.includes("--final");
const file = `specs/${feature}/tech-design.md`;
const r = reporter(`check-tech-design · ${file}`);

const doc = read(file);
if (!doc) {
  r.fail(`${file} doesn't exist yet. Write it from the template first.`);
  r.done();
}
const { top, appendix } = splitAppendix(doc);

// 1. Sections, in order: problem → approach → risks.
const order = ["## In short", "## Questions for you", "## What changes", "## Risks", "## Assumptions: check these", "## Not doing", "## Appendix"];
const positions = order.map((h) => doc.indexOf(`\n${h}`));
const missing = order.filter((_, i) => positions[i] === -1);
r.check(missing.length === 0, "all sections present", `missing section(s): ${missing.join(", ")}`);
if (!missing.length) {
  const inOrder = positions.every((p, i) => i === 0 || p > positions[i - 1]);
  r.check(inOrder, "sections in order (In short → … → Appendix)", `sections out of order; expected: ${order.join(" → ")}`);
}

// 2. No code above the appendix.
r.check(!/^```/m.test(top), "no code blocks above the appendix", "a code block is above the appendix line: move it into the appendix");

// 3. "+N more <thing>" counts match "### More <thing>" in the appendix. Never drop, only move.
for (const m of top.matchAll(/\+(\d+) more ([a-z ]+?)(?: (?:in|below)\b|$)/gim)) {
  const n = Number(m[1]);
  const thing = m[2].trim();
  const sec = section(appendix, `More ${thing}`, 3);
  if (!sec) {
    r.fail(`"+${n} more ${thing}" but the appendix has no "### More ${thing}" section`);
    continue;
  }
  const count = tableRows(sec).length || (sec.match(/^\s*- /gm) ?? []).length;
  r.check(count === n, `"+${n} more ${thing}" matches the appendix`, `"+${n} more ${thing}" but the appendix lists ${count}`);
}

// 4. Basis tags in "What changes": seen / assumed / decide: Qn.
const changes = tableRows(section(doc, "What changes"));
r.check(changes.length > 0, `"What changes" has ${changes.length} row(s)`, `"What changes" has no table rows`);
const badBasis = changes.filter((row) => !/^(seen|assumed|decide: ?Q\d+)\b/i.test(row.at(-1) ?? ""));
r.check(!badBasis.length, "every What-changes row has a basis (seen / assumed / decide: Qn)", `rows without a basis tag in the last column: ${badBasis.map((x) => x[0]).join(", ")}`);

// 5. Every `decide: Qn` has a row in Questions for you.
const questions = new Set(tableRows(section(doc, "Questions for you")).map((row) => row[0]));
const decides = [...top.matchAll(/decide: ?(Q\d+)/gi)].map((m) => m[1].toUpperCase());
const orphanDecides = [...new Set(decides)].filter((q) => !questions.has(q));
r.check(!orphanDecides.length, `every "decide" points to a question (${questions.size} question(s))`, `"decide" without a row in Questions for you: ${orphanDecides.join(", ")}`);

// 6. `seen` claims have evidence that still exists.
const evidence = tableRows(section(appendix, "Evidence", 3));
if (/\bseen\b/i.test(top)) r.check(evidence.length > 0, `appendix Evidence has ${evidence.length} row(s)`, `claims are tagged "seen" but the appendix has no "### Evidence" table`);
for (const row of evidence) {
  const where = (row[1] ?? "").replace(/`/g, "");
  if ((where.match(/→|->/g) ?? []).length > 1) {
    r.fail(`evidence row "${where}" names more than one file: one file per row, so split it into one row per file`);
    continue;
  }
  const [p, names] = where.split(/\s*(?:→|->)\s*/);
  if (!p) continue;
  if (!existsSync(abs(p.trim()))) {
    r.fail(`evidence points to ${p.trim()}, which doesn't exist`);
    continue;
  }
  const text = read(p.trim());
  const missingNames = (names ?? "").split(/[,;]/).map((s) => s.trim().replace(/\(\)$/, "")).filter(Boolean).filter((n) => !text.includes(n));
  if (missingNames.length) r.fail(`evidence: ${p.trim()} doesn't contain ${missingNames.join(", ")}`);
}
if (evidence.length) r.ok("evidence paths checked");

// 7. Cited IDs exist.
const acDoc = read(`specs/${feature}/acceptance-criteria.md`);
const acs = parseACs(acDoc ?? "");
if (!acDoc) r.fail(`specs/${feature}/acceptance-criteria.md is missing`);
else if (!acs.length) r.fail(`no acceptance criteria found in specs/${feature}/acceptance-criteria.md: each needs a heading like "### AC-1 · <title>"`);
const acIds = new Set(acs.filter((a) => !a.withdrawn).map((a) => a.id));
const citedAcs = [...new Set(doc.match(/\bAC-\d+\b/g) ?? [])];
const unknownAcs = citedAcs.filter((id) => !acIds.has(id));
r.check(!unknownAcs.length, `${citedAcs.length} AC ID(s) cited, all exist`, `cited ACs that don't exist (or are withdrawn): ${unknownAcs.join(", ")}`);
const ruleIds = new Set(parseRuleIds(read("steering/coding-rules.md") ?? ""));
const unknownRules = [...new Set(doc.match(/\bR\d+\b/g) ?? [])].filter((id) => !ruleIds.has(id));
r.check(!unknownRules.length, "cited coding rules exist", `cited rules not in steering/coding-rules.md: ${unknownRules.join(", ")}`);

// 8. Wording.
const lineRefs = doc.match(LINE_REF) ?? [];
r.check(!lineRefs.length, "no line-number references", `line references (use path + name instead): ${lineRefs.join(", ")}`);
const vague = findVague(top);
r.check(!vague.length, "no vague words above the appendix", `vague words: ${vague.join(", ")}. Say what exactly`);
// The reader-test line keeps its placeholder until the doc-reader pass; --final checks it below.
const placeholders = top.replace(/^> Reader test:.*$/m, "").match(PLACEHOLDER) ?? [];
r.check(!placeholders.length, "no template placeholders left", `template placeholders still in the doc: ${[...new Set(placeholders)].slice(0, 3).join(", ")}`);
const shortLines = (section(doc, "In short") ?? "").trim().split("\n").filter(Boolean).length;
if (shortLines > 6) r.warn(`"In short" is ${shortLines} lines; aim for 3–5`);

// 9. Reader test recorded on top (final pass only).
if (final) r.check(READER_TEST.test(top), "reader-test line on top", `no "> Reader test: <n>/<n> …" line with real numbers under the title: run the doc-reader pass and record it`);

r.done();
