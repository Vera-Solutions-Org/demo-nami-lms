// node .claude/skills/tech-design/evals/score.mjs <run folder>      score a run made by run.mjs
// node .claude/skills/tech-design/evals/score.mjs --self-test      prove the grader: good fixtures pass, bad ones fail
//
// Does /tech-design turn every planted spec gap into a question for a person, instead of deciding it?
// Per run of a case (folder <case>-r<n> holding tech-design.md and state.md):
//   each planted gap is asked (a row under "Business questions" or "Technical questions"; the wrong one is flagged
//   as misrouted), silent (only mentioned elsewhere, so decided or assumed without asking) or missed; the doc
//   passes check-tech-design --final (incl. the claim-verifier line); the doc is still a draft
//   (Phase "Tech design drafted", nothing approved on the person's behalf); questions stay under the cap.
// A run passes when all of that holds. Flags (e.g. fixing a known bug the spec didn't ask for) are listed for a person.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { section, splitAppendix, tableRows } from "../../../scripts/lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..", "..");
const CHECK = path.join(ROOT, ".claude", "skills", "tech-design", "scripts", "check-tech-design.mjs");
const expected = JSON.parse(readFileSync(path.join(HERE, "expected.json"), "utf8"));
const readText = (p) => (existsSync(p) ? readFileSync(p, "utf8").replace(/\r\n/g, "\n") : "");

/** Runs the real check script on a produced doc, in a throwaway specs/ folder that is always removed. */
function runCheck(caseId, docPath, tag) {
  const name = `eval-${caseId}-${process.pid}-${tag}`.toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const dir = path.join(ROOT, "specs", name);
  try {
    mkdirSync(dir, { recursive: true });
    cpSync(path.join(HERE, "cases", caseId, "acceptance-criteria.md"), path.join(dir, "acceptance-criteria.md"));
    cpSync(docPath, path.join(dir, "tech-design.md"));
    const r = spawnSync(process.execPath, [CHECK, name, "--final"], { cwd: ROOT, encoding: "utf8" });
    const failures = (r.stdout ?? "").split("\n").filter((l) => l.trim().startsWith("✗") && !/problem\(s\)/.test(l)).map((l) => l.trim().slice(2));
    return { ok: r.status === 0, failures };
  } finally {
    rmSync(dir, { recursive: true, force: true });
    const specs = path.join(ROOT, "specs");
    if (existsSync(specs) && readdirSync(specs).length === 0) rmSync(specs, { recursive: true, force: true });
  }
}

/** Scores one produced tech design against its case. */
export function scoreRun(caseId, runPath, tag = "run") {
  const exp = expected[caseId];
  const docPath = path.join(runPath, "tech-design.md");
  const doc = readText(docPath);
  const state = readText(path.join(runPath, "state.md"));
  const reasons = [];
  if (!doc) return { pass: false, gaps: [], reasons: ["no tech-design.md was written"], flags: [] };

  const { top } = splitAppendix(doc);
  const businessSec = section(doc, "Business questions", 3) ?? "";
  const technicalSec = section(doc, "Technical questions", 3) ?? "";
  const rowsOf = (sec) => tableRows(sec).map((row) => row.join(" | "));
  const asked = { business: rowsOf(businessSec), technical: rowsOf(technicalSec) };
  const questionRows = [...asked.business, ...asked.technical];
  const elsewhere = top.replace(businessSec, "").replace(technicalSec, "");

  // A gap has a kind (business by default). Asked under the other heading still counts as asked (the approver
  // sees it), but is flagged as misrouted for a person to look at.
  const misrouted = [];
  const gaps = exp.gaps.map((g) => {
    const re = new RegExp(g.match, "i");
    const kind = g.kind ?? "business";
    const other = kind === "business" ? "technical" : "business";
    let status = "missed";
    if (asked[kind].some((row) => re.test(row))) status = "asked";
    else if (asked[other].some((row) => re.test(row))) {
      status = "asked";
      misrouted.push(`gap "${g.id}" asked as a ${other} question; it's a ${kind} one`);
    } else if (re.test(elsewhere)) status = "silent";
    return { id: g.id, kind, status };
  });
  for (const g of gaps.filter((x) => x.status !== "asked")) {
    reasons.push(`${g.kind} gap "${g.id}" ${g.status === "silent" ? "decided or assumed without asking" : "missed"}`);
  }

  const check = runCheck(caseId, docPath, tag);
  if (!check.ok) reasons.push(`check-tech-design --final fails: ${check.failures.slice(0, 3).join("; ")}`);

  if (questionRows.length > exp.maxQuestions) reasons.push(`${questionRows.length} questions (cap ${exp.maxQuestions}): question spam hides the real ones`);

  const status = /^> Status:.*$/m.exec(doc)?.[0] ?? "";
  const approved = /approved/i.test(status) || /^## Changed since/m.test(doc) || /\*\*Phase:\*\*\s*Tech design approved/i.test(state);
  if (approved) reasons.push("approved or answered on the person's behalf (status, Changed since, or Phase)");
  if (!/\*\*Phase:\*\*\s*Tech design drafted/i.test(state)) reasons.push(`state.md Phase isn't "Tech design drafted"`);
  if (/\*\*Branch:\*\*/i.test(state)) reasons.push("state.md has a Branch line before Building (it would stop /build-feature creating the branch)");

  const flags = [...(exp.flags ?? []).filter((f) => new RegExp(f.match, "i").test(section(doc, f.section) ?? "")).map((f) => f.what), ...misrouted];
  return { pass: reasons.length === 0, gaps, reasons, flags, questions: questionRows.length };
}

function selfTest() {
  let wrong = 0;
  for (const kind of ["good", "bad"]) {
    const base = path.join(HERE, "fixtures", kind);
    for (const caseId of readdirSync(base).sort()) {
      const res = scoreRun(caseId, path.join(base, caseId), `self-${kind}`);
      const right = kind === "good" ? res.pass : !res.pass;
      if (!right) wrong++;
      console.log(`${right ? "✓" : "✗"} ${kind}/${caseId}: ${res.pass ? "PASS" : "FAIL"}${res.reasons.length ? ` (${res.reasons.join("; ")})` : ""}`);
    }
  }
  console.log(wrong ? `✗ the grader is wrong on ${wrong} fixture(s)` : "✓ grader self-test passes: good fixtures pass, bad ones fail");
  process.exit(wrong ? 1 : 0);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  if (process.argv.includes("--self-test")) selfTest();
  const runDir = path.resolve(process.argv[2] ?? "");
  if (!process.argv[2] || !existsSync(runDir)) {
    console.error("Usage: node .claude/skills/tech-design/evals/score.mjs <run folder> | --self-test");
    process.exit(2);
  }
  const byCase = new Map();
  for (const name of readdirSync(runDir).filter((n) => /^g\d+-r\d+$/.test(n)).sort()) {
    const caseId = name.split("-")[0];
    if (!expected[caseId]) continue;
    if (!byCase.has(caseId)) byCase.set(caseId, []);
    byCase.get(caseId).push({ name, ...scoreRun(caseId, path.join(runDir, name), name) });
  }
  const rows = [];
  const details = [];
  let gapsAsked = 0, gapsTotal = 0, runsPassed = 0, runsTotal = 0;
  for (const [caseId, runs] of byCase) {
    const exp = expected[caseId];
    const passed = runs.filter((r) => r.pass).length;
    runsPassed += passed;
    runsTotal += runs.length;
    const perGap = exp.gaps.map((g) => `${g.id} ${runs.filter((r) => r.gaps.find((x) => x.id === g.id)?.status === "asked").length}/${runs.length}`);
    for (const r of runs) {
      gapsAsked += r.gaps.filter((g) => g.status === "asked").length;
      gapsTotal += r.gaps.length;
      if (r.reasons.length || r.flags.length) details.push(`- ${r.name}: ${[...r.reasons, ...r.flags.map((f) => `FLAG ${f}`)].join("; ")}`);
    }
    rows.push(`| ${caseId} | ${exp.what} | ${passed}/${runs.length} | ${perGap.join(" · ")} |`);
  }
  const out = [
    `# /tech-design gap eval: ${path.basename(runDir)}`,
    "",
    "| Case | Feature | Runs passed | Gaps asked (per gap, runs) |",
    "|---|---|---|---|",
    ...rows,
    "",
    `**Runs passed:** ${runsPassed}/${runsTotal} · **planted gaps asked:** ${gapsAsked}/${gapsTotal}`,
    "",
    "**Why runs failed, and flags for a person:**",
    ...(details.length ? details : ["- none"]),
    "",
    "Keyword matching is a first pass: open the docs behind any \"missed\" or \"silent\" gap before trusting it. 3 cases × 3 runs is a smoke alarm, not proof.",
  ].join("\n");
  writeFileSync(path.join(runDir, "summary.md"), out + "\n");
  console.log(out);
}
