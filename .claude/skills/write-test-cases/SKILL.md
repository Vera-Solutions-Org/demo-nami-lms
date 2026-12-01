---
name: write-test-cases
description: >
  QA, step 1: write test cases for one feature from its specs only (never the code), in the
  team's format, into sdd/spec/<feature>/test-case.md. Use when the team says "write the test
  cases" or QA starts. Can start as soon as the tech design is approved, in parallel with Build.
user-invocable: true
context: fork
agent: qa-tester
background: false
---

# write-test-cases

## 1. Context to load (print these paths first)
- `state.md`: the feature folder
- `sdd/spec/<feature>/mockups/acceptance-criteria.md` and `mockups/flows.md`
- `sdd/spec/<feature>/one-pager.md`, `tech-design.md`, `task.md` (for scope and risks, not implementation)
- `sdd/steering/testing-scope-by-feature-type.md`, `sdd/steering/example-test-cases.md`

## 2. Steps
1. Name the feature type(s) from `testing-scope-by-feature-type.md` (e.g. new business rule + cross-persona flow). List the test types that scope requires.
2. For each acceptance criterion: at least one **positive** and one **negative** case, plus any boundary the scope asks for.
3. Write every case in the exact format of `example-test-cases.md`: `### TC-<feature>-<nn>: <title>`, Criterion, Type, Persona, Given, Steps, Expected.
4. Write them to `sdd/spec/<feature>/test-case.md`, grouped by criterion.
5. Run the check (below). Fix anything it flags.
6. List anything the specs don't define (e.g. "what happens if Dev unmarks someone?") as **spec gaps** at the end of the file.

## 3. Checks (print the result)
- `node .claude/skills/write-test-cases/scripts/check-test-cases.mjs sdd/spec/<feature>` passes: every case has all fields, every criterion has a positive and a negative case.
- Every case can be run by a person who has never seen the code.

## Never
- Read the code. If you need to know how something behaves and the specs don't say, that's a spec gap.
