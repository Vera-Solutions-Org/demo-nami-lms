---
name: run-test-cases
description: >
  QA, step 2: run the approved test cases in a real browser through Playwright MCP against
  the target URL, with a screenshot per case, and write sdd/spec/<feature>/test-report.md.
  Use after test-case.md is approved, when the team says "run the tests" or "test it".
user-invocable: true
context: fork
agent: qa-tester
background: false
---

# run-test-cases

## 1. Context to load (print these paths first)
- `state.md`: the feature folder and the **QA target URL** (line `QA target:`). If there's none, ask.
- `sdd/spec/<feature>/test-case.md` (approved cases only)

## 2. Steps
1. Confirm with the team that the target was just reset to its start state. Don't continue until they say yes.
2. For each case, in order:
   - Set up the **Given** through the app's screens (switch persona from the home page).
   - Do the **Steps** with the Playwright MCP browser tools, exactly as written.
   - Compare what's on screen with **Expected**. Take a screenshot into `sdd/spec/<feature>/screenshots/<TC-id>.png`.
   - Record **pass** or **fail**. For a fail: what you saw instead, and whether you think the **app**, the **test** or the **spec** is wrong.
3. Write `sdd/spec/<feature>/test-report.md`: a summary line (passed / failed / blocked), a table (case · result · screenshot · note), then the failures in detail.
4. Update nothing else. People review the report.

## 3. Checks (print the result)
- Every approved case has a result and a screenshot.
- Every failure has a "app / test / spec" call with one line of reasoning.

## Never
- Change a test case to make it pass. A wrong case is a finding for the team.
