// node .claude/skills/tech-design/scripts/check-tech-design.mjs <feature> [--final]
// Checks specs/<feature>/tech-design.md against the agreed format (steering/conventions.md, /tech-design template).
// --final also requires the reader-test and claims-verified lines at the top, and a verifier verdict on every
// Evidence row (added after the doc-reader and claim-verifier passes).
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
const CLAIMS_VERIFIED = /^> Claims verified: .*\d+\/\d+/m;
const MAX_QUESTIONS = 5;

// 1. Sections, in order: the approver view, then the builder view.
const order = ["## In short", "## Decisions needed", "### Business questions", "### Technical questions", "## Major changes", "## What changes", "## Spikes needed", "## Risks", "## Assumptions: check these", "## Not doing", "## Appendix"];
const positions = order.map((h) => doc.indexOf(`\n${h}`));
const missing = order.filter((_, i) => positions[i] === -1);
r.check(missing.length === 0, "all sections present", `missing section(s): ${missing.join(", ")}`);
if (!missing.length) {
  const inOrder = positions.every((p, i) => i === 0 || p > positions[i - 1]);
  r.check(inOrder, "sections in order (In short → Decisions needed → … → Appendix)", `sections out of order; expected: ${order.join(" → ")}`);
}
for (const h of ["Technical decisions", "How each AC is met"]) {
  r.check(section(appendix, h, 3) !== null, `appendix has "### ${h}"`, `appendix is missing "### ${h}" (the builder view)`);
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

// 4. Decisions needed: each kind is a table with its own IDs, or says "None". Aim for 5 or fewer of each.
const isNone = (text) => /^\s*(?:<!--[\s\S]*?-->\s*)*none\b/i.test(text ?? "");
const questions = new Set();
for (const [heading, prefix] of [["Business questions", "Q"], ["Technical questions", "TQ"]]) {
  const body = section(doc, heading, 3) ?? "";
  const rows = tableRows(body);
  if (!rows.length) {
    r.check(isNone(body), `${heading}: none`, `"### ${heading}" has no table rows and doesn't say "None": write the questions or "None"`);
    continue;
  }
  const badIds = rows.filter((row) => !new RegExp(`^${prefix}\\d+$`).test(row[0]));
  r.check(!badIds.length, `${heading}: ${rows.length}, IDs ${prefix}n`, `${heading} rows need IDs like ${prefix}1: ${badIds.map((x) => x[0] || "(empty)").join(", ")}`);
  const noRec = rows.filter((row) => !(row[3] ?? "").trim());
  r.check(!noRec.length, `${heading}: each has a recommendation`, `${heading} without a recommendation: ${noRec.map((x) => x[0]).join(", ")}`);
  if (rows.length > MAX_QUESTIONS) r.warn(`${rows.length} ${heading.toLowerCase()}; aim for ${MAX_QUESTIONS} or fewer (more usually means the feature is too big, or minor gaps should be assumptions)`);
  for (const row of rows) questions.add(row[0]);
}

// 5. Major changes: a table where every row says whether it can be undone, or "None".
const majorBody = section(doc, "Major changes") ?? "";
const major = tableRows(majorBody);
if (!major.length) r.check(isNone(majorBody), "Major changes: none", `"## Major changes" has no table rows and doesn't say "None"`);
else {
  const noUndo = major.filter((row) => !(row[2] ?? "").trim());
  r.check(!noUndo.length, `Major changes: ${major.length}, each says whether it can be undone`, `major changes without "Can it be undone?": ${noUndo.map((x) => x[0]).join(", ")}`);
}

// 6. Basis tags in "What changes": seen / assumed / decide: Qn or TQn. Every decide points to a question.
const changes = tableRows(section(doc, "What changes"));
r.check(changes.length > 0, `"What changes" has ${changes.length} row(s)`, `"What changes" has no table rows`);
const badBasis = changes.filter((row) => !/^(seen|assumed|decide: ?T?Q\d+)\b/i.test(row.at(-1) ?? ""));
r.check(!badBasis.length, "every What-changes row has a basis (seen / assumed / decide: Qn or TQn)", `rows without a basis tag in the last column: ${badBasis.map((x) => x[0]).join(", ")}`);
const decides = [...top.matchAll(/decide: ?(T?Q\d+)/gi)].map((m) => m[1].toUpperCase());
const orphanDecides = [...new Set(decides)].filter((q) => !questions.has(q));
r.check(!orphanDecides.length, `every "decide" points to a question (${questions.size} question(s))`, `"decide" without a row in Decisions needed: ${orphanDecides.join(", ")}`);

// 7. Spikes: rows with an ID, steps, a time box and a result (pending until the developer runs it), or "None needed".
const spikeBody = section(doc, "Spikes needed") ?? "";
const spikes = tableRows(spikeBody);
if (!spikes.length) r.check(isNone(spikeBody), "Spikes needed: none", `"## Spikes needed" has no table rows and doesn't say "None needed."`);
else {
  const incomplete = spikes.filter((row) => !/^S\d+$/.test(row[0]) || row.length < 7 || row.slice(1, 7).some((c) => !c.trim()));
  r.check(!incomplete.length, `Spikes needed: ${spikes.length}, each complete`, `spike rows need an ID (S1), question, how to try it, expected, time box, if yes / if no and a result ("pending" until run): ${incomplete.map((x) => x[0] || "(empty)").join(", ")}`);
  const pending = spikes.filter((row) => /^pending\b/i.test(row[6] ?? "")).map((row) => row[0]);
  if (pending.length) r.warn(`spike(s) still pending: ${pending.join(", ")}. The approver decides whether to approve before the result`);
}

// 8. `seen` claims have evidence that still exists; on --final, a verifier verdict on every row.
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
if (final && evidence.length) {
  const badVerdict = evidence.filter((row) => !/^(confirmed|corrected|not checked)\b/i.test(row[2] ?? ""));
  r.check(!badVerdict.length, "every Evidence row has a verifier verdict", `Evidence rows need a Verifier verdict (confirmed / corrected / not checked); a "wrong" claim is fixed above or made "assumed": ${badVerdict.map((x) => x[0]).join(" | ")}`);
}

// 9. Cited IDs exist.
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

// 10. Wording.
const lineRefs = doc.match(LINE_REF) ?? [];
r.check(!lineRefs.length, "no line-number references", `line references (use path + name instead): ${lineRefs.join(", ")}`);
const vague = findVague(top);
r.check(!vague.length, "no vague words above the appendix", `vague words: ${vague.join(", ")}. Say what exactly`);
// The reader-test and claims-verified lines keep their placeholders until those passes; --final checks them below.
const placeholders = top.replace(/^> (Reader test|Claims verified):.*$/gm, "").match(PLACEHOLDER) ?? [];
r.check(!placeholders.length, "no template placeholders left", `template placeholders still in the doc: ${[...new Set(placeholders)].slice(0, 3).join(", ")}`);
const shortLines = (section(doc, "In short") ?? "").trim().split("\n").filter(Boolean).length;
if (shortLines > 6) r.warn(`"In short" is ${shortLines} lines; aim for 3–5`);

// 11. Reader test and claim verification recorded on top (final pass only).
if (final) {
  r.check(READER_TEST.test(top), "reader-test line on top", `no "> Reader test: <n>/<n> …" line with real numbers under the title: run the doc-reader pass and record it`);
  r.check(CLAIMS_VERIFIED.test(top), "claims-verified line on top", `no "> Claims verified: <n>/<n> confirmed …" line with real numbers under the title: run the claim-verifier pass and record it`);
}

r.done();
