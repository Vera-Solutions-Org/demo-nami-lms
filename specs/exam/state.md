# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (approved by Claude (dry run 1), 2026-12-02) · tasks approved (approved by Claude (dry run 1), 2026-12-02)
**Branch:** exam · base 9b80c20
**Progress:** 1 of 11 tasks done
**Now:** T1 · An exam must have one to five questions, each with four answers and exactly one correct: done (`validateExam` in `lib/domain/exam.ts`)
**Blocked on:** nothing for T2–T4. Open, not blocking yet: @eng-leads adds the R6 exception for Q1 A (today's Live courses without an exam) to `steering/coding-rules.md` before T5.
**Changed from the plan:** nothing. Suggestion (not acted on): `check-ac-tests.mjs` warns that evidence rows for tests without an AC id "no longer exist", because it only collects AC-named titles; it could collect every title.
**Next:** /build-feature exam T2 (has the migration: a person says yes before it runs on the local database)
