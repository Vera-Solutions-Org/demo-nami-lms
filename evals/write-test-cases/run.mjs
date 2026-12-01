// Evals for the write-test-cases skill.
// Test cases check the app. Evals check the harness that writes them.
//
// For each golden pair (evals/write-test-cases/golden/NN-name/):
//   input    = feature.md + mockups/flows.md + mockups/acceptance-criteria.md
//   expected = expected/test-case.md (written and checked by a person)
// the runner sends the skill's own instructions (SKILL.md) + the QA steering + the input to
// headless Claude, then scores the answer:
//   1. Code checks (always): the team's format, and a positive + negative case per criterion.
//   2. LLM judge (--judge): did it miss any expected case, or test behaviour the specs don't have?
// A pair passes when every check passes. Score = passes / pairs.
//
// Usage (from the repo root, in a normal terminal, not inside Claude Code):
//   node evals/write-test-cases/run.mjs                 # code checks
//   node evals/write-test-cases/run.mjs --judge         # + LLM judge
//   node evals/write-test-cases/run.mjs --model haiku   # compare models
//   node evals/write-test-cases/run.mjs --only 02
// Then change one line in .claude/skills/write-test-cases/SKILL.md, rerun, and compare.
import { spawn, spawnSync } from "node:child_process";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
const MODEL = value("model");
const ONLY = value("only");
const JUDGE = flag("judge");

const read = (p) => readFile(p, "utf8");
const stripFrontmatter = (md) => md.replace(/^---[\s\S]*?\n---\s*\n/, "");
const stripFences = (s) => s.trim().replace(/^```(?:markdown|md)?\s*\n/, "").replace(/\n```\s*$/, "").trim() + "\n";

function claude(prompt) {
  const cliArgs = ["-p", "--tools", "", "--strict-mcp-config", "--setting-sources", "user",
    "--no-session-persistence", "--output-format", "text", "--max-budget-usd", "1"];
  if (MODEL) cliArgs.push("--model", MODEL);
  return new Promise((resolve, reject) => {
    // Run from a temp folder so the repo's CLAUDE.md isn't loaded: the prompt is the whole context.
    const child = spawn("claude", cliArgs, { cwd: tmpdir(), shell: process.platform === "win32" });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`claude exited ${code}: ${err.slice(0, 300)}`))));
    child.stdin.end(prompt);
  });
}

const skill = stripFrontmatter(await read(path.join(ROOT, ".claude/skills/write-test-cases/SKILL.md")));
const scope = await read(path.join(ROOT, "sdd/steering/testing-scope-by-feature-type.md"));
const format = await read(path.join(ROOT, "sdd/steering/example-test-cases.md"));
const checker = path.join(ROOT, ".claude/skills/write-test-cases/scripts/check-test-cases.mjs");

const goldenDir = path.join(HERE, "golden");
const pairs = (await readdir(goldenDir)).filter((d) => !d.startsWith(".") && (!ONLY || d.startsWith(ONLY))).sort();
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const runDir = path.join(HERE, "runs", stamp);
await mkdir(runDir, { recursive: true });

console.log(`Evaluating write-test-cases on ${pairs.length} golden pairs · model: ${MODEL ?? "default"} · judge: ${JUDGE ? "on" : "off"}`);

async function evaluate(pair) {
  const dir = path.join(goldenDir, pair);
  const [feature, flows, criteria, expected] = await Promise.all([
    read(path.join(dir, "feature.md")),
    read(path.join(dir, "mockups/flows.md")),
    read(path.join(dir, "mockups/acceptance-criteria.md")),
    read(path.join(dir, "expected/test-case.md")),
  ]);
  const prompt = [
    "You are running the team's `write-test-cases` skill inside an evaluation.",
    "You have no tools: every file you would read is included below. Skip steps that run scripts.",
    "Reply with ONLY the full content of test-case.md. No preamble, no code fences.",
    "\n=== SKILL: write-test-cases ===\n" + skill,
    "\n=== sdd/steering/testing-scope-by-feature-type.md ===\n" + scope,
    "\n=== sdd/steering/example-test-cases.md ===\n" + format,
    "\n=== feature ===\n" + feature,
    "\n=== mockups/flows.md ===\n" + flows,
    "\n=== mockups/acceptance-criteria.md ===\n" + criteria,
  ].join("\n");

  const out = path.join(runDir, `${pair}.md`);
  let generated;
  try {
    generated = stripFences(await claude(prompt));
  } catch (e) {
    return { pair, pass: false, code: "error", judge: "-", note: e.message };
  }
  await writeFile(out, generated);

  const check = spawnSync(process.execPath, [checker, dir, out], { encoding: "utf8" });
  const codeOk = check.status === 0;
  const codeNote = codeOk ? "" : check.stdout.split("\n").filter((l) => l.startsWith("✗")).slice(0, 2).join("; ");

  let judgeOk = true;
  let judgeNote = "";
  if (JUDGE) {
    const judgePrompt = [
      "You compare test cases written by an AI with test cases a careful human tester wrote for the same specs.",
      'Reply with ONLY JSON: {"missed": ["…"], "invented": ["…"]}.',
      "missed = expected cases (by intent) that the generated set does not cover.",
      "invented = generated cases that test behaviour the specs below do not describe.",
      "\n=== specs ===\n" + feature + "\n" + flows + "\n" + criteria,
      "\n=== expected (human) ===\n" + expected,
      "\n=== generated (AI) ===\n" + generated,
    ].join("\n");
    try {
      const raw = await claude(judgePrompt);
      const verdict = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
      judgeOk = !verdict.missed?.length && !verdict.invented?.length;
      judgeNote = [verdict.missed?.length ? `missed: ${verdict.missed.join(" | ")}` : "", verdict.invented?.length ? `invented: ${verdict.invented.join(" | ")}` : ""].filter(Boolean).join("; ");
      await writeFile(path.join(runDir, `${pair}.judge.json`), JSON.stringify(verdict, null, 2));
    } catch (e) {
      judgeOk = false;
      judgeNote = `judge failed: ${e.message.slice(0, 120)}`;
    }
  }
  return { pair, pass: codeOk && judgeOk, code: codeOk ? "pass" : "fail", judge: JUDGE ? (judgeOk ? "pass" : "fail") : "-", note: [codeNote, judgeNote].filter(Boolean).join("; ") };
}

const results = await Promise.all(pairs.map(evaluate));
const passed = results.filter((r) => r.pass).length;
const table = [
  `# Eval run ${stamp}`,
  "",
  `Skill: write-test-cases · model: ${MODEL ?? "default"} · judge: ${JUDGE ? "on" : "off"}`,
  "",
  "| Pair | Result | Code checks | Judge | Note |",
  "|---|---|---|---|---|",
  ...results.map((r) => `| ${r.pair} | ${r.pass ? "✓" : "✗"} | ${r.code} | ${r.judge} | ${r.note.replace(/\|/g, "/")} |`),
  "",
  `**Score: ${passed} / ${results.length}**`,
].join("\n");
await writeFile(path.join(runDir, "summary.md"), table + "\n");
console.log("\n" + table + `\n\nOutputs: ${path.relative(ROOT, runDir)}/`);
process.exit(passed === results.length ? 0 : 1);
