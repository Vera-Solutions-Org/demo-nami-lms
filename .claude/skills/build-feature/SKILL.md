---
name: build-feature
description: >
  Build one feature test-first from its approved task.md: for each task, a failing test,
  then the code, then green; update state.md after each task; then a reviewer subagent
  critiques the diff before people review it. Use only after the team has approved
  tech-design.md and task.md, when they say "build it" or "start building".
user-invocable: true
---

# build-feature

## 1. Context to load (print these paths first)
- `state.md`: confirm the tech design and tasks are **approved**. If not, stop and say so.
- `sdd/spec/<feature>/tech-design.md`, `sdd/spec/<feature>/task.md`
- `sdd/steering/project-conventions.md`, `sdd/steering/coding-best-practices.md`
- Only the code files the current task changes.

## 2. Steps
For each unticked task in `task.md`, in order:
1. Say which task and which AC IDs it covers.
2. **Write the failing test first.** Run `npm test` and show it failing for the right reason.
3. Write the code. Follow the patterns in `architecture.md` and the surrounding code.
4. If the task adds a migration: write the new file, then run `npm run db:migrate`. A person must approve this step.
5. Run `npm test` until it's green. Tick the task in `task.md`. Add one line to `state.md` under Done.

When every task is ticked:

6. Start the `code-reviewer` subagent on the diff (`git diff main`), with `tech-design.md` and the two Build steering files.
7. Show its findings as a table: file, finding, severity, suggested fix. Ask the team to mark each one **accept / revise / reject / escalate**.
8. Apply the accepted fixes, rerun `npm test`, and record the approval (who, when) in `state.md`. Phase: "Build (done)".

## 3. Checks (print the result)
- `npm test` is green, and every new rule in `lib/domain` has a test.
- `npm run lint` shows no new errors.
- Every task is ticked and every AC ID appears in at least one test name or test comment.

## Never
- Skip the failing test. A test that never failed proves nothing.
- Change a migration that has already been applied.
- Read `.env` or `db/seed/people.mjs`.
