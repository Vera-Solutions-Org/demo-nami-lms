# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (approved by Claude (dry run 1), 2026-12-02) · tasks approved (approved by Claude (dry run 1), 2026-12-02)
**Branch:** exam · base 9b80c20
**Progress:** 3 of 11 tasks done
**Now:** T3 · Today's "Complete course" can't be used to skip a course's exam: done (`completeCourse` in `lib/data/learning.ts` refuses a course with exam questions under its existing lock; `completeCourseAction` passes the reason on; `FinishStep` shows it inline; data test in `lib/data/exam.test.ts`). PR 1 (T1–T3) is complete.
**Blocked on:** nothing for T4. A person runs `npm run db:migrate` to apply `002_exams.sql` to the local dev database (not run yet; needed before T4's screens work on `npm run dev:local`, and before T3's message can be checked by hand). Open, not blocking yet: @eng-leads adds the R6 exception for Q1 A (today's Live courses without an exam) to `steering/coding-rules.md` before T5.
**Changed from the plan:** `completeCourse` returns `true | false | { ok: false, reason }` instead of a full result type (tech design, Decisions in detail), so the existing `toBe(true)` / `toBe(false)` assertions in `lib/data/learning.test.ts` stay unchanged (test rule T3). Agreed by: nobody yet; the person reviewing T3 should confirm. Suggestions (not acted on): `check-ac-tests.mjs` warns that evidence rows for tests without an AC id "no longer exist", because it only collects AC-named titles; it could collect every title. `npm run test:e2e` can't start while `npm run dev:local` is running in the same folder; stop it first.
**Next:** /build-feature exam T4 (and the hand check of T3's button message, see T3's Reviewer checks)
