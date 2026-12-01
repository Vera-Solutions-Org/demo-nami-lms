---
name: plan-build
description: >
  Plan the build for one feature: explore the code and read the approved specs in
  parallel, then write sdd/spec/<feature>/tech-design.md and task.md (small tasks, each
  with its tests). Stops for the team's approval before any code is written. Use when
  Design is approved and the team says "plan the build" or "write the tech design".
user-invocable: true
---

# plan-build

## 1. Context to load (print these paths first)
- `state.md`
- `sdd/steering/architecture.md`, `schema.md`, `project-conventions.md`, `coding-best-practices.md`
- The specs are read by a subagent (below), not here, to keep this session's context clean.

## 2. Steps
1. Start **two subagents in parallel**, in one message:
   - `spec-reader`: `sdd/spec/<feature>/one-pager.md` and everything in `mockups/`. Ask for the list of behaviours, each with its AC IDs.
   - `code-explorer`: the behaviours in one line each (from the one-pager's Needs). Ask which files change, which patterns to copy, and what could break.
2. Using only their summaries and the Build steering, write `sdd/spec/<feature>/tech-design.md` from `tech-design-template.md`.
3. Write `sdd/spec/<feature>/task.md` from `task-template.md`: tasks small enough to review in one sitting, in build order. Each task lists the AC IDs it covers and the test it starts with.
4. Run the check (below). Fix anything it flags.
5. Update `state.md`: phase "Build (plan review)".
6. **Stop.** Summarise the design in 5 lines and ask the team to approve, change or reject it. Do not start building.

## 3. Checks (print the result)
- `node .claude/skills/plan-build/scripts/check-coverage.mjs sdd/spec/<feature>` passes: every acceptance criterion is covered by a task.
- Every schema change is a new migration file, never an edit to an applied one.
- Every new business rule is in `lib/domain` with a test listed in a task.

## Never
- Write or change code. This skill only plans.
