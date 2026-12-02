# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (psawant75, 2026-12-02) · tasks approved (psawant75, 2026-12-02)
**Branch:** exam · base a92939c
**Progress:** 10 of 11 tasks done (from the checkboxes in tasks.md)
**Now:** T10 done: completeCourse refuses a course with an exam (AC-6). Also a T5 fix commit: ExamForm keyed on question ids (stale form after save, Next Activity). psawant75 asked to build all remaining tasks in one session (one commit per task)
**Blocked on:** nothing. Local database: migration 002 not yet applied (dev:local wasn't running); the next `npm run dev:local` applies it
**Changed from the plan:** Q1 answered B: existing Live courses stay Live without an exam (R6 exception, task T1). T6: the existing canGoLive unit test's calls gained the new questionCount argument (1), assertions unchanged (approved signature; test rule T3). T9 (psawant75 agreed, 2026-12-02): "creates a course…" browser test expects "Take the exam" where it expected "Complete course"; screens (phone) takes the exam when the course has one. T10 (psawant75 agreed, 2026-12-02): "records one completion even when called twice (R9)" builds its course with liveCourseWithoutExam, assertions unchanged. Suggestion (not done): check-ac-tests warns that rule-only tests "no longer exist" though they do
**Next:** /build-feature exam T11
