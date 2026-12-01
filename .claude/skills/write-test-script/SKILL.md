---
name: write-test-script
description: >
  QA, step 3: turn the approved, passing test cases into a Playwright script in
  sdd/spec/<feature>/playwright/, so the team can rerun them any time, and run it once.
  Use after run-test-cases, when the team says "make it repeatable" or "write the script".
user-invocable: true
context: fork
agent: qa-tester
background: false
---

# write-test-script

## 1. Context to load (print these paths first)
- `state.md`: the feature folder and the QA target URL
- `sdd/spec/<feature>/test-case.md`, `sdd/spec/<feature>/test-report.md` (script only the cases that passed)

## 2. Steps
1. For each passing case, use the Playwright MCP browser to find stable locators on the live page: roles and accessible names first (`getByRole('button', { name: 'Mark attended' })`), then `data-testid`. Never CSS classes.
2. Write `sdd/spec/<feature>/playwright/<feature>.spec.ts`: one `test()` per case, named with its TC id, with the Given/Steps/Expected as comments. Use `baseURL` (no hard-coded URLs).
3. Run it once: `npx playwright test sdd/spec/<feature>/playwright`. If a test fails, compare with the report: fix a **script** mistake, but report an **app** or **spec** problem instead of hiding it.
4. Print the run summary and the list of cases covered.

## 3. Checks (print the result)
- One `test()` per passing case, each named with its TC id.
- No CSS-class locators, no `waitForTimeout`, no hard-coded URLs.
- The run result is shown as it came out (pass/fail counts).

## Never
- Write test code by hand outside this skill's output folder, or edit app code to make a test pass.
