# Review: Exam
> Base 9b80c20 · head 4b46c8d · 2026-12-02 · code-reviewer

## Reviewer report
**Verdict:** Changes needed (1 must fix)

**Tests changed or deleted** (read these first):
- `e2e/helpers.ts`: adds the `writeOneQuestionExam` helper only.
- `e2e/lms.spec.ts`: two tests now write an exam before going Live, and one assertion changed from "Complete course" to "Next".
- `e2e/screens.spec.ts`: the phone run no longer clicks Complete or takes the done-screen shot.
- `lib/data/learning.test.ts`: the `liveCourse` helper now sets Live directly in SQL instead of calling `setCourseStatus`, and its `expect(result.ok)` is gone.
- `lib/domain/course.test.ts`: the `canGoLive` calls use the new argument shape and the old assertions are kept. Two AC-4 cases were added.

**Findings**

| # | file:line | Rule | What's wrong | Severity | Fix |
|---|---|---|---|---|---|
| 1 | e2e/screens.spec.ts:38 | T3 | `if (!size.endsWithExam) {` drops the phone run's Complete click, its "Course complete" wait and its `05-done` shot. That weakens an existing test, and T5 said only setup would change. The comment on lines 10-11 says the skip lasts "until the learner can take the exam (T10)", and T10 is in this same diff. On the phone, `04-reader-last` now also captures the exam step instead of the last page. | must fix | On the phone run, answer the exam and submit, then wait for "Course complete" and take `05-done`. Otherwise get a person to sign off on the reduced coverage (so far only "Claude (dry run 1)" has agreed). |
| 2 | lib/data/learning.ts:112 | R3 | `if (rows.length === 0) return { ok: false, reason: EXAM_CHANGED };` makes a scoring decision in the query layer. `scoreExam` itself would accept zero questions and zero answers as `{ ok: true, correct: 0, total: 0 }`, and `scorePercent` would then divide by zero. | should fix | Move the "no questions means the exam changed" refusal into `scoreExam` in `lib/domain/exam.ts`, with a unit test, and drop the guard here. |

**Unsure**
- `lib/data/learning.test.ts:25`: the tech design and T5 say the `liveCourse` helper should save a one-question exam and then set Live. Instead it sets `status = 'live'` in SQL and drops `expect(result.ok).toBe(true)`. Following the design would make the existing `completeCourse` tests fail, so the change looks necessary. But the change from the design is written down only in `state.md` and agreed only by Claude (dry run 1), so a person should confirm it.
- `e2e/lms.spec.ts:147`: an existing assertion changed from "Complete course" to "Next". It doesn't look weaker, since it matches the new behaviour. Still, T5 said existing assertions wouldn't change, and only Claude (dry run 1) has agreed to this one.
- The R6 exception for the seeded courses that are Live without an exam (Q1 A) still isn't in `steering/coding-rules.md`, and T5 says it depends on it. That file isn't in this diff, so I couldn't check this against a changed line.
- `lib/data/learning.ts:146`: `completeCourse` itself refuses a course that has exam questions, rather than calling a `lib/domain` rule. The tech design approves this, so it isn't a finding. Flagging it in case you'd still rather have the rule in the domain layer.

## Verification
```
check-findings · specs/exam/review.md
  ✓ #1 e2e/screens.spec.ts:38 · T3 · must fix
  ✓ #2 lib/data/learning.ts:112 · R3 · should fix
Kept 2 · Dropped 0
```

## Decisions
| # | Finding (file:line · rule) | Decision | Why / how |
|---|---|---|---|
| 1 | e2e/screens.spec.ts:38 · T3 | accept | T10 is in this diff, so the phone run can take the exam: answer, submit, wait for "Course complete", take `05-done` (Claude, dry run 1) |
| 2 | lib/data/learning.ts:112 · R3 | accept | An exam with no questions is a scoring decision; `scoreExam` should refuse it with a unit test, and `scorePercent` must never see a total of 0 (Claude, dry run 1) |

Accepted: 2 of 2

> Note (dry run 1): this file was written by the person, not `/review-code`: the session's Write to `specs/exam/review.md` was denied by a settings rule (see the dry-run report).
