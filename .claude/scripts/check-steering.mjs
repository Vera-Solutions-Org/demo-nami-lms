// npm run check:harness  (node .claude/scripts/check-steering.mjs)
// Keeps the steering honest: the index matches the files, headers say who reads them and those readers really
// load them, rule IDs line up, no line-number references, CLAUDE.md stays short, skills and rules are well-formed.
import { existsSync } from "node:fs";
import { LINE_REF, abs, listFiles, parseRuleIds, read, reporter, section, tableRows } from "./lib.mjs";

const r = reporter("check-steering");

const skills = listFiles(".claude/skills", (f) => f.endsWith("/SKILL.md"));
const agents = listFiles(".claude/agents", (f) => f.endsWith(".md"));
const skillName = (f) => f.split("/").at(-2);
const agentName = (f) => f.split("/").at(-1).replace(/\.md$/, "");
const readers = new Map([...skills.map((f) => [skillName(f), f]), ...agents.map((f) => [agentName(f), f])]);

// 1. The index matches the files.
const index = read("steering/README.md");
const rows = tableRows(section(index ?? "", "The matrix"));
const indexed = new Map(rows.map((row) => [row[0].replace(/`/g, ""), row]));
const steeringFiles = listFiles("steering", (f) => f.endsWith(".md") && !f.endsWith("README.md"));
const ruleFiles = listFiles(".claude/rules", (f) => f.endsWith(".md"));
for (const f of [...steeringFiles, ...ruleFiles, "REVIEW.md"]) {
  r.check(indexed.has(f), `${f} is in steering/README.md`, `${f} isn't listed in the steering/README.md matrix`);
}
for (const f of indexed.keys()) if (!existsSync(abs(f))) r.fail(`steering/README.md lists ${f}, which doesn't exist`);

// 2. Headers, and "Read by" is true: each named skill or agent mentions the file it's said to load.
for (const f of [...steeringFiles, "REVIEW.md"]) {
  const text = read(f) ?? "";
  const head = text.split("\n").slice(0, 8).join("\n");
  const missing = ["**Purpose:**", "**Read by:**", "**Not here:**"].filter((h) => !head.includes(h));
  r.check(!missing.length, `${f} has its three-line header`, `${f} header is missing ${missing.join(", ")}`);
  const readBy = (/\*\*Read by:\*\*(.*?)(?:·|$)/m.exec(head)?.[1] ?? "").toLowerCase();
  const matrixReadBy = (indexed.get(f)?.[4] ?? "").toLowerCase();
  for (const [name, file] of readers) {
    const inHeader = new RegExp(`(^|[^\\w-])/?${name}([^\\w-]|$)`).test(readBy);
    const inMatrix = new RegExp(`(^|[^\\w-])/?${name}([^\\w-]|$)`).test(matrixReadBy);
    if (inHeader !== inMatrix) r.fail(`${f}: "Read by" in the header and in the matrix disagree about ${name}`);
    if (inMatrix && !(read(file) ?? "").includes(f)) r.fail(`${f}: the matrix says ${name} reads it, but ${file} never mentions ${f}`);
  }
}
r.ok("Read-by lines checked against the skills and agents that load each file");

// 3. Path rules have valid-looking frontmatter with paths (broken YAML makes a rule load every session).
for (const f of ruleFiles) {
  const fm = /^---\n([\s\S]*?)\n---/.exec(read(f) ?? "")?.[1] ?? "";
  r.check(/^paths:\s*\[.+\]\s*$/m.test(fm) || /^paths:\s*\n(\s+- .+\n?)+/m.test(fm), `${f} has a paths: list`, `${f} has no paths: list in its frontmatter (it would load every session)`);
}

// 4. Skills: name matches the folder, a description, side-effect skills are person-started, short.
for (const f of skills) {
  const text = read(f) ?? "";
  const fm = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? "";
  const name = /^name:\s*(.+)$/m.exec(fm)?.[1].trim();
  r.check(name === skillName(f), `${f}: name matches its folder`, `${f}: name "${name}" doesn't match the folder "${skillName(f)}"`);
  r.check(/^description:\s*\S/m.test(fm), `${f}: has a description`, `${f}: no description, so it can't be matched or understood`);
  r.check(/^disable-model-invocation:\s*true/m.test(fm), `${f}: only a person starts it`, `${f}: missing disable-model-invocation: true (these skills write files or commit)`);
  const lines = text.split("\n").length;
  if (lines > 150) r.warn(`${f} is ${lines} lines; aim for under ~150`);
  if (/<[a-z-]+>/.test(/^description:(.*)$/m.exec(fm)?.[1] ?? "")) r.fail(`${f}: use [arg], not <arg>, in the description`);
}

// 5. Agents: minimum tools and a pinned model.
for (const f of agents) {
  const fm = /^---\n([\s\S]*?)\n---/.exec(read(f) ?? "")?.[1] ?? "";
  r.check(/^tools:\s*\S/m.test(fm), `${f}: lists its tools`, `${f}: no tools: line, so it gets every tool`);
  r.check(/^model:\s*claude-[\w-]+\d/m.test(fm), `${f}: model pinned`, `${f}: pin a full model id (a model change elsewhere shouldn't change this agent silently)`);
  if (/^tools:.*\b(Edit|Write|Bash|Agent)\b/m.test(fm)) r.warn(`${f}: has write, shell or Agent tools; read-only agents should have Read, Glob, Grep only`);
}

// 6. Rule IDs line up between the coding rules and REVIEW.md.
const ruleIds = parseRuleIds(read("steering/coding-rules.md") ?? "");
const dupes = ruleIds.filter((id, i) => ruleIds.indexOf(id) !== i);
r.check(!dupes.length, `coding rules R1–R${ruleIds.length}, no duplicates`, `duplicate rule IDs in coding-rules.md: ${dupes.join(", ")}`);
const reviewIds = [...(read("REVIEW.md") ?? "").matchAll(/^\| (R\d+) \|/gm)].map((m) => m[1]);
const notInRules = reviewIds.filter((id) => !ruleIds.includes(id));
const notInReview = ruleIds.filter((id) => !reviewIds.includes(id));
r.check(!notInRules.length, "every R-rule in REVIEW.md exists in coding-rules.md", `REVIEW.md cites rules that don't exist: ${notInRules.join(", ")}`);
if (notInReview.length) r.warn(`coding rules with no review rule: ${notInReview.join(", ")}`);

// 7. No line-number references anywhere Claude reads as steering (review findings on a diff are the exception).
const steeringText = ["CLAUDE.md", "REVIEW.md", ...steeringFiles, ...ruleFiles, ...skills, ...agents, ...listFiles(".claude/skills", (f) => /\/(references|template)/.test(f))];
for (const f of steeringText) {
  const refs = (read(f) ?? "").match(LINE_REF);
  if (refs) r.fail(`${f}: line-number references (${refs.slice(0, 3).join(", ")}); use path + name`);
}
r.ok(`no line-number references in ${steeringText.length} steering, skill and agent files`);

// 8. CLAUDE.md stays short: it loads on every task.
const claudeLines = (read("CLAUDE.md") ?? "").split("\n").length;
if (claudeLines > 200) r.fail(`CLAUDE.md is ${claudeLines} lines; over ~200 means it's doing a steering file's job`);
else if (claudeLines > 100) r.warn(`CLAUDE.md is ${claudeLines} lines; aim for under ~100`);
else r.ok(`CLAUDE.md is ${claudeLines} lines`);

// 9. One owner per fact: a rule's bold title appears only in coding-rules.md.
for (const m of (read("steering/coding-rules.md") ?? "").matchAll(/^\*\*(R\d+)\. (.+?)\*\*/gm)) {
  const phrase = m[2].replace(/[.,]$/, "");
  const copies = steeringText.filter((f) => f !== "steering/coding-rules.md" && (read(f) ?? "").includes(phrase));
  if (copies.length) r.warn(`${m[1]}'s text is copied into ${copies.join(", ")}; cite "${m[1]}" instead`);
}

r.done();
