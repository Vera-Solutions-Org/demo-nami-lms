# Review rules

> **Purpose:** what every reviewer checks on a diff, how serious each thing is, what to leave alone, and how to report.
> **Read by:** code-reviewer (via `/review-code`), `/code-review`, people · **Owner:** @eng-leads
> **Not here:** how to write the code → `steering/coding-rules.md` (R-rules, cited by ID below) · test-data rules in full → `.claude/rules/tests.md` (T-rules)

<!-- Maintainers: every rule must be checkable on one changed line. Add a rule after a real miss, with an eval case
     (`.claude/skills/review-code/evals/`). Change this file in its own reviewed PR, never inside a feature branch (`/review-code` warns when a
     branch changes it). Rule IDs are what the evals expect. -->

## How to report

1. **Verdict first, one line:** "Approve", "Changes needed (N must fix)", or "No blocking issues". An empty findings table is a good result.
2. **Tests changed or deleted:** list every existing test file this diff changes or deletes, so a person reads those first. Write "none" if none.
3. **Findings**, most severe first, as a table with exactly these columns (`check-findings` reads them): `| # | file:line | Rule | What's wrong | Severity | Fix |`. One sentence for what's wrong; severity is must fix, should fix or nit. Quote the changed line in a few words. A finding without a rule ID from this file and a line in the diff isn't a finding: move it to Unsure.
4. **Unsure:** things you couldn't confirm, one line each. Don't drop them and don't inflate them.
5. At most 3 nits. Never cap must-fix.

## Severity

- **must fix:** breaks a rule below marked must fix, an acceptance criterion, or the approved tech design.
- **should fix:** breaks a rule below marked should fix.
- **nit:** anything else worth one sentence. At most 3.

## Rules (each checkable on a changed line)

| ID | Rule | Counts as broken when… | Severity |
|---|---|---|---|
| R1 | Only `lib/data` talks to the database | `sql` or a query appears outside `lib/data/*` (scripts in `db/` excepted) | must fix |
| R2 | One user action, one transaction; lock what you check | A data function makes two or more writes outside one `sql.begin`, or reads a row to allow a write without `for update` | must fix |
| R3 | Business rules in `lib/domain`, with a test | A page, component, action or query decides a business outcome itself; or a new `lib/domain` function has no test | should fix |
| R4 | Server Action shape | An action skips `requirePersona`, or passes an argument to `lib/data` without zod validation | must fix |
| R5 | The server enforces; the UI only hides | A rule is enforced only by hiding or disabling something in a component | must fix |
| R6 | A Live course always passes the go-live rules | A write can leave a Live course failing a `lib/domain/course.ts` rule | must fix |
| R7 | Learners see only Live courses | A learner-side read doesn't filter on Live, or a Draft course renders for a learner | must fix |
| R8 | Client components get only what the viewer may see | A `"use client"` component receives a field the viewer mustn't see (e.g. a correct answer, another person's data) | must fix |
| R9 | "Only once" is a database constraint | A once-only rule is enforced by a check in code with no `unique` constraint behind it | must fix |
| R10 | Rich text sanitised on save and render | HTML reaches `dangerouslySetInnerHTML` or the database without `sanitizeRichText` | must fix |
| R11 | Parameterised SQL | SQL text is built from a variable, or `sql.unsafe` receives input | must fix |
| R12 | Schema changes are new migrations | A committed migration is edited, or a new table or column has no line in `steering/schema.md` | should fix |
| S1 | Does what was approved, nothing more | The diff changes behaviour no task in `specs/<feature>/tasks.md` asked for (a "Not doing" item, a drive-by fix) | should fix |
| S2 | Every acceptance criterion has a test that names it | A task's AC has no test with its ID in the name | should fix |
| T1–T6 | Test-data rules (`.claude/rules/tests.md`) | T1 a fixture supplies a value the code should produce · T3 an existing test was weakened · T5 real-looking personal data | T1, T3, T5 must fix; others should fix |

## Do not report

- Problems in code this diff didn't change, even if they're real. They go to a separate ticket.
- Formatting and style: ESLint and the formatter own them.
- Anything `npm test`, `npm run typecheck`, `npm run lint` or the browser tests already catch.
- Performance guesses without evidence in the diff.
- Alternatives that are a matter of taste, and "consider adding" suggestions not tied to a rule.
