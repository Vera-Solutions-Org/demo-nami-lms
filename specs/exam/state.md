# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (approved by Claude (dry run 1), 2026-12-02) · tasks approved (approved by Claude (dry run 1), 2026-12-02)
**Branch:** exam · base 9b80c20
**Progress:** 2 of 11 tasks done
**Now:** T2 · Store a course's exam: the admin saves the whole exam at once and reads it back: done (`db/migrations/002_exams.sql`, `saveExam` / `getExamForAdmin` / `questionCount` in `lib/data/courses.ts`, data tests in `lib/data/exam.test.ts`)
**Blocked on:** nothing for T3–T4. A person runs `npm run db:migrate` to apply `002_exams.sql` to the local dev database (not approved in the T2 session, so not run yet; needed before T4's screens work on `npm run dev:local`). Open, not blocking yet: @eng-leads adds the R6 exception for Q1 A (today's Live courses without an exam) to `steering/coding-rules.md` before T5.
**Changed from the plan:** nothing. Suggestions (not acted on): `check-ac-tests.mjs` warns that evidence rows for tests without an AC id "no longer exist", because it only collects AC-named titles; it could collect every title. `npm run test:e2e` can't start while `npm run dev:local` is running in the same folder (Next allows one dev server per folder); stop it first.
**Next:** /build-feature exam T3
