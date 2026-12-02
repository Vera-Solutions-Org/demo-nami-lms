# Review: Exam (review 2)
> Base 9b80c20 · head 93f4063 · 2026-12-02 · code-reviewer
> Review 1 (head 4b46c8d): 2 findings, Accepted: 2 of 2, fixed as T12–T13. Its full text is in git history (commit 814356d).

## Reviewer report
**Verdict:** No blocking issues

**Tests changed or deleted** (read these first):
- `e2e/helpers.ts`: adds only the `writeOneQuestionExam` helper.
- `e2e/lms.spec.ts`: two tests now write an exam before going Live. One assertion changed from "Complete course" to "Next" (line 147).
- `e2e/screens.spec.ts`: the phone run now answers the exam, submits, waits for "Course complete" and the score, and takes `05-done` again. This fixes review 1's finding 1.
- `lib/data/learning.test.ts`: the `liveCourse` helper now sets Live directly in SQL instead of calling `setCourseStatus`, and its `expect(result.ok)` is gone.
- `lib/domain/course.test.ts`: the `canGoLive` calls use the new argument shape and keep the old assertions. Two AC-4 cases were added.

**Findings**

| # | file:line | Rule | What's wrong | Severity | Fix |
|---|---|---|---|---|---|

No findings. Both fixes from review 1 are in place:
- **T12:** at `e2e/screens.spec.ts:38` the phone run submits the exam and takes `05-done`.
- **T13:** `scoreExam` refuses an exam with no questions (`lib/domain/exam.ts:899` in the diff, with a unit test), and `submitExam` no longer checks for that itself.

**Unsure**
- `lib/data/learning.test.ts:25`: `` await sql`update courses set status = 'live' ...` `` replaces the tech design's plan (T5) for the `liveCourse` helper, which was to save a one-question exam and then call `setCourseStatus`. It also drops the `expect(result.ok)`. It looks necessary, because `completeCourse` now refuses any course with an exam, but only Claude (dry run 1) has agreed to it. A person should confirm under T1/T3.
- `e2e/lms.spec.ts:147`: the existing assertion changed from "Complete course" to "Next". T5 said assertions wouldn't change. This one matches the new behaviour, but only Claude (dry run 1) has agreed.
- `e2e/screens.spec.ts:37`: on the phone, `04-reader-last` now captures the exam step instead of the last page, because the Next loop carries on into the exam. T12 asked for coverage "back to what it was before T5, plus the exam". `state.md` says nobody has agreed to this yet.
- The R6 exception for the seeded courses that are Live without an exam (Q1 A) is still missing from `steering/coding-rules.md`. The domain change at `lib/domain/course.ts:17` relies on it. That file isn't in this diff.
- `lib/data/learning.ts:144`: `if (questionCount > 0) return { ok: false, ... }` decides the refusal in the data layer, not in a `lib/domain` rule. The tech design approves this, so it isn't an R3 finding.
- `lib/data/learning.ts:65-71`: `getLiveCourse` reads questions and options in two separate statements, outside a transaction. If an admin saves the exam between the two reads, a learner can see questions with no answers until they reload. Submitting is still refused safely, and no rule covers reads.
- T13's "Works when" names a data test for a Live course whose exam is gone, but none exists (`state.md` notes this). The `submitExam` refusal for that case is covered only by the new unit test in `lib/domain/exam.test.ts`.

## Verification
```
check-findings · specs/exam/review.md
Kept 0 · Dropped 0
```

## Decisions
| # | Finding (file:line · rule) | Decision | Why / how |
|---|---|---|---|

Accepted: 0 of 0

> Note (dry run 1): saved by the person, verbatim from `/review-code`'s denied Write (the settings rule that blocks `specs/exam/review.md`; see the dry-run report).
