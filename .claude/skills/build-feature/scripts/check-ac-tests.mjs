// node .claude/skills/build-feature/scripts/check-ac-tests.mjs <feature>
// Every acceptance criterion has a test that names it, and every such test was seen failing before it passed
// (recorded in specs/<feature>/test-evidence.md). A test that never failed proves nothing.
import { featureArg, listFiles, parseACs, read, reporter, tableRows } from "../../../scripts/lib.mjs";

const feature = featureArg("node .claude/skills/build-feature/scripts/check-ac-tests.mjs <feature> [--only AC-1,AC-3]");
const onlyArg = process.argv.includes("--only") ? (process.argv[process.argv.indexOf("--only") + 1] ?? "") : null;
const only = onlyArg === null ? null : new Set(onlyArg.split(",").map((s) => s.trim()).filter((s) => /^AC-\d+$/.test(s)));
if (only && only.size === 0) {
  console.log(`check-ac-tests · ${feature}\n  ! --only was given no AC IDs (a task that covers no AC): nothing to check\n✓ all checks pass (1 warning(s))`);
  process.exit(0);
}
const r = reporter(`check-ac-tests · ${feature}${only ? ` · only ${[...only].join(", ")}` : ""}`);

const acs = parseACs(read(`specs/${feature}/acceptance-criteria.md`) ?? "").filter((a) => !a.withdrawn && (!only || only.has(a.id)));
if (!acs.length) {
  r.fail(`no acceptance criteria found in specs/${feature}/acceptance-criteria.md (headings "### AC-n · title")`);
  r.done();
}

// Test titles that name an AC: it("AC-3 · …") / test("AC-3 · …") in unit and browser tests.
const testFiles = [...listFiles("lib", (f) => f.endsWith(".test.ts")), ...listFiles("e2e", (f) => f.endsWith(".spec.ts"))];
const tests = [];
for (const f of testFiles) {
  for (const m of (read(f) ?? "").matchAll(/\b(?:it|test)\s*\(\s*(["'`])(.*?)\1/g)) {
    for (const id of m[2].match(/\bAC-\d+\b/g) ?? []) tests.push({ id, title: m[2], file: f });
  }
}

const evidence = tableRows(read(`specs/${feature}/test-evidence.md`) ?? "");
// Columns: Task | AC | Test | Failed first (why) | Passed

for (const ac of acs) {
  const mine = tests.filter((t) => t.id === ac.id);
  if (!mine.length) {
    r.fail(`${ac.id} · ${ac.title}: no test names it (add "${ac.id} · …" to the test title)`);
    continue;
  }
  const seenFailing = evidence.filter((row) => (row[1] ?? "").includes(ac.id) && (row[3] ?? "").trim() && (row[4] ?? "").trim());
  if (!seenFailing.length) {
    r.fail(`${ac.id} · ${ac.title}: ${mine.length} test(s), but none recorded as failing first in test-evidence.md`);
    continue;
  }
  r.ok(`${ac.id} · ${ac.title}: ${mine.length} test(s) (${[...new Set(mine.map((t) => t.file))].join(", ")}), seen failing first`);
}

// Evidence rows must point at tests that still exist.
const titles = new Set(tests.map((t) => t.title));
for (const row of evidence) {
  const name = (row[2] ?? "").replace(/`/g, "").trim();
  if (name && !titles.has(name)) r.warn(`test-evidence.md names a test that no longer exists: "${name}"`);
}

r.done();
