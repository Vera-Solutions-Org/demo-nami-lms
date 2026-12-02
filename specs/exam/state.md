# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (psawant75, 2026-12-02) · tasks approved (psawant75, 2026-12-02)
**Branch:** exam · base a92939c
**Progress:** 11 of 11 tasks done (from the checkboxes in tasks.md)
**Now:** all tasks built (psawant75 asked for all in one session; one commit per task, plus one T5 fix commit). All 8 ACs pass check-ac-tests; npm test, typecheck, lint and test:e2e pass
**Blocked on:** nothing. Local database: migration 002 not yet applied (dev:local wasn't running); the next `npm run dev:local` applies it. Draft PR #1 has only T1: T2–T11 aren't pushed
**Changed from the plan:** Q1 answered B: existing Live courses stay Live without an exam (R6 exception, task T1). T6: the existing canGoLive unit test's calls gained the new questionCount argument (1), assertions unchanged (approved signature; test rule T3). T9 (psawant75 agreed, 2026-12-02): "creates a course…" browser test expects "Take the exam" where it expected "Complete course"; screens (phone) takes the exam when the course has one. T10 (psawant75 agreed, 2026-12-02): "records one completion even when called twice (R9)" builds its course with liveCourseWithoutExam, assertions unchanged. T5 fix: ExamForm keyed on question ids (stale form after save under Next Activity). Suggestion (not done): check-ac-tests warns that rule-only tests "no longer exist" though they do
**Next:** /review-code exam
