// Checks that every claim in a one-pager cites its evidence.
// Usage: node .claude/skills/discover/scripts/check-citations.mjs <one-pager.md>
// A claim = a bullet or table row in the evidence-bearing sections.
// A citation = [I-nn] (interview), [A: …] (analytics) or [W: …] (web).
import { readFile } from "node:fs/promises";

const file = process.argv[2];
if (!file) {
  console.error("Usage: check-citations.mjs <one-pager.md>");
  process.exit(2);
}

const NEEDS_CITATION = ["Problem", "Evidence", "Who it affects", "Solution ideas", "Success metrics"];
const CITATION = /\[(I-\d+|A:[^\]]+|W:[^\]]+)\]/;

const lines = (await readFile(file, "utf8")).split(/\r?\n/);
let section = "";
const missing = [];
let claims = 0;

lines.forEach((line, i) => {
  const heading = line.match(/^##\s+(.*)/);
  if (heading) {
    section = heading[1].replace(/\(.*\)/, "").trim();
    return;
  }
  if (!NEEDS_CITATION.includes(section)) return;
  const text = line.trim();
  const isClaim =
    (text.startsWith("- ") && text.length > 2) ||
    (section === "Problem" && text && !text.startsWith("<!--")) ||
    (text.startsWith("|") && !/^\|[\s|:-]+\|$/.test(text) && !/^\|\s*Metric\s*\|/.test(text));
  if (!isClaim) return;
  claims++;
  if (!CITATION.test(text)) missing.push(`  line ${i + 1} [${section}]: ${text.slice(0, 90)}`);
});

if (claims === 0) {
  console.log("✗ No claims found. Is the one-pager filled in?");
  process.exit(1);
}
if (missing.length) {
  console.log(`✗ ${missing.length} of ${claims} claims have no citation:`);
  console.log(missing.join("\n"));
  process.exit(1);
}
console.log(`✓ All ${claims} claims cite their evidence.`);
