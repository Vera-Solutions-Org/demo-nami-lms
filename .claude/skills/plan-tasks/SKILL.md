---
name: plan-tasks
description: Breaks an approved tech design into small, ordered tasks a person can review in minutes. Writes specs/[feature]/tasks.md, checks every acceptance criterion is covered, runs a cold-reader test, then stops for approval. Use after /tech-design is approved, or when someone says "plan the tasks", "break it down", "task list for [feature]".
argument-hint: [feature]
disable-model-invocation: true
---
# plan-tasks

Goal: `specs/$0/tasks.md`: an ordered list of small tasks, each one behaviour a person can review in about 5 minutes, together covering every acceptance criterion. Done when `check-tasks.mjs $0 --final` passes and the person approves the order and scope.

## Standing rules (all session)
- Plan only: no code, tests or migrations. Why: the person approves the plan before the build starts.
- Small tasks are for the person reading the diff, not for Claude: one behaviour each, about one layer's worth of change plus its test.
- Task blocks name the layer and the visible effect ("Backend: save the rating, refusing learners who haven't finished"), never file paths or code names. Why: the build step finds the files; the plan stays readable and doesn't go stale.
- Cite `AC-n · title` and `Rn`; never copy Given/When/Then text into tasks. Why: a copy drifts when the AC changes.

## 1. Context (loaded for you)
!`node .claude/scripts/print.mjs specs/$0/state.md specs/$0/tech-design.md specs/$0/acceptance-criteria.md`

!`node .claude/scripts/print.mjs steering/conventions.md steering/coding-rules.md`

If `state.md`'s Phase isn't "Tech design approved" (or "Tasks drafted", when revising), stop: run `/tech-design $0` first, or ask the person to approve it.

## 2. Steps
1. **Write** `specs/$0/tasks.md` from `${CLAUDE_SKILL_DIR}/template.md`, with `${CLAUDE_SKILL_DIR}/references/example-tasks.md` as the one worked example (a different feature: take the shape only).
   - **Order** so the app works after every task: storage → rules → server → screens, or a thin slice through all layers for one behaviour at a time when that reads better.
   - **Every task** fills every field of the template's task block.
   - **Every task must be provable by a test at its end**, of a kind from `.claude/rules/tests.md`. A task whose behaviour can only be seen through a screen that a later task builds is in the wrong order, or should be one vertical slice.
   - **Rule exceptions are tasks.** If the approved tech design accepts an exception to an `Rn` (or another steering change), add a steering task before the first task that relies on it: What changes `- Steering: record the exception to Rn in the coding rules (what it allows, why, until when)`, Covers `—`, no test, flagged `**Needs a person:**` (a lead approves the wording). It's the one task with no test. Why: the team rule changes in the same PR as the code, reviewed like any other change, and the build never stops waiting for someone to edit steering by hand.
   - **Flag** a task that changes the database or decides who sees what with `**Needs a person:**` and why (a migration someone runs, a rule worth a second look).
   - **Group** tasks into PRs of about 400 changed lines or fewer.
2. **Check** with `node .claude/skills/plan-tasks/scripts/check-tasks.mjs $0`. Fix and rerun until ✓. If it warns about more than ~10 tasks, ask the person whether to split the feature; never merge tasks to fit.
3. **Reader test.** Start `doc-reader` on `specs/$0/tasks.md` (and `specs/$0/acceptance-criteria.md`) with these core questions: In what order do we build, and why? Pick any task: what changes, and how do we know it works? What must the reviewer judge by hand? Is any task too big to say in one sentence? Why a subagent: a fresh reader who didn't see this conversation finds what the plan assumes but doesn't say; you can't, because you know it. For each **blocks** spot: fix the plan, or reject it with the reason in the plan's closing notes; a spot that needs a person's decision goes back to the tech design, not into the plan. **Minor** spots: fix the quick ones and count the rest. At most 2 rounds; round 2 lists round 1's blocking spots so the reader says whether each is resolved. Put the result under the title, counting both rounds: `> Reader test: <n>/4 core and <n>/<n> own questions answered from the doc · <n> blocking spots: <n> fixed, <n> rejected · <n> minor: <n> fixed`.
4. **Final check:** `node .claude/skills/plan-tasks/scripts/check-tasks.mjs $0 --final` → ✓.
5. **Update `state.md`:** Phase "Tasks drafted", Progress "0 of [n]", Next "approve, then /build-feature $0".
6. **Stop for the person.** Show the plan table, the PR grouping and the reader-test line. On approval, set `state.md` to Phase "Tasks approved" with who approved and the date, and Next to `/build-feature $0`.

## Gotchas
- A task that "adds the table, the rules and the screen" is three tasks. If Works when needs "and", split it.
- The tech design's Not doing list is binding: a task that sneaks one in fails review (REVIEW.md S1).
- Browser tests depend on the seed (see `.claude/rules/tests.md`): if a task changes seeded behaviour, its What changes says so.

## Never
- Tick a checkbox here. Why: only `/build-feature` ticks them, after the task's tests pass.
