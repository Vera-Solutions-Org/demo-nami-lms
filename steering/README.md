# Steering: the index

> **Purpose:** the one place that says what each steering file holds, what it doesn't, and what loads it.
> **Read by:** people; `npm run check:harness` checks this table against the files · **Owner:** @eng-leads
> **Not here:** the rules themselves → the files below

Steering is the written context Claude can't get from the code: decisions, patterns to copy and not to copy, what breaks if you touch something, and the rules reviewers cite. **Nothing here loads on every session.** `CLAUDE.md` points here; the skills, subagents and path rules below load each file when it's needed.

## The matrix

| File | Purpose | Here | Not here → | Read by | Loaded how |
|---|---|---|---|---|---|
| `steering/coding-rules.md` | Rules R1–R12 that code follows and reviewers cite | Rules, each with its reason and an example to copy | Patterns and flows → `architecture.md`; review format → `REVIEW.md` | tech-design, plan-tasks, build-feature, functional-analyst, code-explorer, code-reviewer | Injected into the skills (`` !`node .claude/scripts/print.mjs …` ``); the agents read it first |
| `steering/architecture.md` | How the parts connect; what to copy; decisions | Flow, patterns to copy and not to copy, relationships, decisions | Rule text → `coding-rules.md`; file-type gotchas → `.claude/rules/` | tech-design, build-feature, code-explorer | Injected into the skills; code-explorer reads it first |
| `steering/schema.md` | What the tables mean | Meanings, invariants, gotchas | Column lists → `db/migrations/` | code-explorer, build-feature | code-explorer reads it first; build-feature prints the path for database tasks |
| `steering/conventions.md` | Where files go; spec formats; naming; "done means" | Placement, spec file formats, test and commit names, the done list | How to write tests → `.claude/rules/tests.md` | plan-tasks, build-feature | Injected into the skills; the check scripts parse its formats |
| `REVIEW.md` | What every reviewer checks on a diff | Review rules with severity, do-not-report list, output format | How to write code → `coding-rules.md` | review-code, code-reviewer | Injected into `/review-code` and passed to code-reviewer in full |
| `.claude/rules/app-router.md` | Next.js 16 gotchas | Loading files, Suspense, params, refresh | Layer rules → `coding-rules.md` | any session | Loads when a file under `app/` is opened |
| `.claude/rules/components.md` | UI conventions | shadcn, forms, dialogs, test ids | — | any session | Loads when a component or page file is opened |
| `.claude/rules/tests.md` | Tests and test data (T1–T7) | Unit vs browser tests, test-data rules | Test names → `conventions.md` | any session | Loads when a test, e2e or seed file is opened |
| `.claude/rules/database.md` | Migrations, seed, db scripts | How schema changes are made and run | Table meanings → `schema.md` | any session | Loads when a file under `db/` or `lib/data/` is opened |

## Keeping it honest

- **Change steering in the same PR as the code that makes it true.** A new table → a line in `schema.md`; a new pattern → a row in `architecture.md`.
- **Add a line only after a repeated mistake or a review miss.** Claude may propose one; a person writes or approves it.
- **On the day a new model ships:** run `/doctor prompt-audit`, the reviewer evals, and `npm run check:harness`; delete lines marked as workarounds that the new model no longer needs.
- `npm run check:harness` checks: every file here exists and has its three-line header; each "Read by" matches this table and the named skill or agent really loads the file; no line-number references; rule IDs in `REVIEW.md` exist.
