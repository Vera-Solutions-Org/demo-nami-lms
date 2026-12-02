// Shared helpers for the harness check scripts. Plain Node (no dependencies), so they run on Mac and Windows.
// Each check prints ✓ or ✗ with a specific message; a script exits 1 if any ✗, 0 otherwise (warnings don't fail).
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
export const abs = (p) => path.join(ROOT, p);
export const read = (p) => (existsSync(abs(p)) ? readFileSync(abs(p), "utf8").replace(/\r\n/g, "\n") : null);

/** Collects results and prints them at the end. */
export function reporter(title) {
  const lines = [];
  let failed = 0;
  let warned = 0;
  return {
    ok: (msg) => lines.push(`  ✓ ${msg}`),
    fail: (msg) => {
      failed++;
      lines.push(`  ✗ ${msg}`);
    },
    warn: (msg) => {
      warned++;
      lines.push(`  ! ${msg}`);
    },
    check(cond, okMsg, failMsg) {
      if (cond) this.ok(okMsg);
      else this.fail(failMsg);
      return cond;
    },
    done() {
      console.log(`${title}\n${lines.join("\n")}`);
      console.log(failed ? `✗ ${failed} problem(s)${warned ? `, ${warned} warning(s)` : ""}` : `✓ all checks pass${warned ? ` (${warned} warning(s))` : ""}`);
      process.exit(failed ? 1 : 0);
    },
  };
}

/**
 * Acceptance criteria from headings like `### AC-3 · title`. People type this file by hand, so `##` or `###`
 * and any of `· : - – —` as the separator are accepted. Withdrawn ones end with "(withdrawn)".
 */
export function parseACs(markdown) {
  const acs = [];
  for (const m of markdown.matchAll(/^#{2,4}\s+\**(AC-\d+)\**\s*[·:\-–—.]\s*(.+)$/gm)) {
    acs.push({ id: m[1], title: m[2].trim(), withdrawn: /\(withdrawn\)\s*$/i.test(m[2]) });
  }
  return acs;
}

/** Coding rule IDs from `**R1. …**` lines in steering/coding-rules.md. */
export function parseRuleIds(markdown) {
  return [...markdown.matchAll(/^\*\*(R\d+)\./gm)].map((m) => m[1]);
}

/** Splits a doc at the appendix heading (`## Appendix…`). */
export function splitAppendix(markdown) {
  const i = markdown.search(/^## Appendix/m);
  return i === -1 ? { top: markdown, appendix: "" } : { top: markdown.slice(0, i), appendix: markdown.slice(i) };
}

/** The body of a `## Heading` (or `### Heading`) section, up to the next heading of the same or higher level. */
export function section(markdown, heading, level = 2) {
  const hashes = "#".repeat(level);
  const re = new RegExp(`^${hashes} ${heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}.*$`, "m");
  const m = re.exec(markdown);
  if (!m) return null;
  const rest = markdown.slice(m.index + m[0].length);
  const next = rest.search(new RegExp(`^#{1,${level}} `, "m"));
  return next === -1 ? rest : rest.slice(0, next);
}

/** Data rows of the first markdown table in a block of text (header and separator removed). */
export function tableRows(text) {
  if (!text) return [];
  const rows = text.split("\n").filter((l) => /^\s*\|/.test(l));
  return rows
    .filter((l) => !/^\s*\|[\s:|-]+\|\s*$/.test(l))
    .slice(1)
    .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
}

/** Template placeholders left in a doc, like `<Feature>` or `<3–5 plain lines…>`. */
export const PLACEHOLDER = /<[A-Za-z0-9][^<>\n]{2,}>/g;

/** The reader-test line, with real numbers in it (not the template's placeholder). */
export const READER_TEST = /^> Reader test: .*\d+\/\d+/m;

/** `path:123` style line references (allowed only in review findings on a diff). */
export const LINE_REF = /\b[\w./@-]+\.(?:ts|tsx|js|mjs|sql|md|json|css):\d+\b/g;

export const VAGUE = [/\bTBD\b/i, /handle (all )?edge cases/i, /appropriate (validation|error handling)/i, /\bsomehow\b/i, /\betc\.?(?=\s|$)/i, /as needed\b/i];

export function findVague(text) {
  const hits = [];
  for (const re of VAGUE) {
    const m = text.match(re);
    if (m) hits.push(m[0]);
  }
  return hits;
}

/** Recursively lists files under a folder (relative paths), skipping node_modules and dot-build folders. */
export function listFiles(dir, filter = () => true) {
  const out = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const name of readdirSync(d)) {
      if (name === "node_modules" || name === ".next" || name === ".data") continue;
      const p = path.join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (filter(rel(p))) out.push(rel(p));
    }
  };
  walk(abs(dir));
  return out;
}

export function featureArg(usage) {
  const feature = process.argv[2];
  if (!feature || !/^[a-z0-9-]+$/.test(feature)) {
    console.error(`Usage: ${usage}`);
    process.exit(2);
  }
  return feature;
}
