---
name: build-feature
description: Builds the next task (or a named one) of an approved task list, test first. Writes a failing test named after the acceptance criterion, sees it fail, makes it pass, runs the checks, ticks the task, rewrites state.md and commits. One task per run. Use when someone says "build the next task", "build T3", or "/build-feature [feature]".
argument-hint: [feature] [task, e.g. T3]
disable-model-invocation: true
---
# build-feature

Goal: one task from `specs/$0/tasks.md` built, proven by a test that was seen failing first, checked, ticked and committed. Done when the checks below print ✓ and the commit `Tn: <title>` exists.

## Standing rules (all session)
- **Test first.** Write the test, run it, and see it fail for the right reason (an assertion about the behaviour, not a typo or a missing import) before writing the code. Why: a test that never failed proves nothing.
- **One task per run, and only that task.** No drive-by fixes, no items from the tech design's Not doing list. If you spot something else, note it in `state.md` under Changed from the plan as a suggestion. Why: the reviewer checks "this task and nothing more" (REVIEW.md S1).
- **Don't change an existing test to make a new one pass** (T3). If one looks wrong, stop and say why.
- **Database commands need a person's yes.** After writing a migration, say in two lines what it changes and whether it can be undone, then run `npm run db:migrate`; the permission prompt lets the person decide.
- The coding rules below apply to every line. Refer to them by ID in commit messages and notes.

## 1. Context (loaded for you)
!`node .claude/scripts/print.mjs specs/$0/state.md specs/$0/tasks.md specs/$0/acceptance-criteria.md specs/$0/tech-design.md`

!`node .claude/scripts/print.mjs steering/coding-rules.md steering/architecture.md steering/conventions.md`

The tech design holds the decisions the person made (Questions for you, Changed since) and the Not doing list: follow them; don't decide those questions again.

If `state.md`'s Phase isn't "Tasks approved" or "Building", stop and say so. Pick the task: `$1` if given, else the first unchecked one. Say which task you're building and which ACs it covers.

**First task only:** if `state.md` has no Branch line, create the feature branch with `git switch -c $0` and write `**Branch:** $0 · base <the commit you branched from, from git log -1 --format=%h>` into `state.md`. `/review-code` reviews everything since that base.

## 2. Steps
1. **Find the code** for this task's layers with Grep and Glob, starting from the patterns to copy in `steering/architecture.md`. Print the paths you'll read before reading them. If the task changes the database, read `steering/schema.md` too.
2. **Write the failing test(s)**, named after the AC: `it("AC-3 · …")`. Pick the smallest kind that proves the behaviour: a pure rule → a unit test in `lib/domain`; storing, refusing, "once only", "Live only" → a data test in `lib/data` (real Postgres, its own rows); a screen or flow → a browser test in `e2e/`. Follow `.claude/rules/tests.md` (it loads when you open a test file).
3. **Run it and see it fail** (`npm test`, or `npx playwright test <file>`). Add a row to `specs/$0/test-evidence.md` (create it with the header `| Task | AC | Test | Failed first (why) | Passed |` if it's missing): the task, the AC, the exact test title, and the failure in a few words.
4. **Make it pass** with the smallest change that follows the rules and the approved design. Schema changes follow R12 and are applied with `npm run db:migrate` as in the standing rules.
5. **Run the checks:** `npm test`, `npm run typecheck`, `npm run lint`; plus `npm run test:e2e` if a screen changed. Fill in the Passed column.
6. **Check Works when** by doing it (the test, or the running app on `npm run dev:local`), and say what you saw.
7. **Tick** the task's box in `tasks.md`, **rewrite** `state.md` (format in `steering/conventions.md`; Phase "Building"), and **commit** only this task's files: `Tn: <title>`, with the AC IDs in the body.
8. **Stop and report:** what changed (paths), the test that went red → green, anything the person must look at (Needs a person, rules leaned on). Suggest `/clear` before the next task; `state.md` is where the next session picks up.

## Gotchas
- The Stop hook runs `npm test` (unit + data) whenever code changed. If it sends you back, fix the code, not the test.
- Route types (`PageProps<"/…">`) for a new page exist only after `next typegen`, which `npm run typecheck` runs first. Don't chase "Cannot find name PageProps" by hand.
- Every new route that reads data needs its own `loading.tsx` (`.claude/rules/app-router.md`), or `next build` fails.
- Browser tests run against the seed, in file order; `lms.spec.ts` clicks Complete on seeded courses. Change seeded behaviour and those tests change in the same task.
- `requirePersona` sends you to the landing page if the database is empty: start `npm run dev:local` (it seeds the first time).
- `/rewind` undoes file edits but not a migration that has run or a commit. Undo those with a person.

## 3. Checks (print the result)
- `node .claude/scripts/check-ac-tests.mjs $0 --only <this task's AC IDs, comma-separated>` → ✓ each AC has a test that names it and was seen failing first. On ✗, add the missing test or evidence row; don't tick the task.
- `npm test`, `npm run typecheck`, `npm run lint` pass.

## Never
- Tick a box whose tests haven't passed. Why: the checkboxes are the only record of done.
- Run `db:reset`, `git push` or a deploy. Why: they throw away data or reach shared systems; a person does those (ask rules enforce it).
