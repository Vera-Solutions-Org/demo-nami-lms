# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (psawant75, 2026-12-02) · tasks approved (psawant75, 2026-12-02)
**Branch:** exam · base a92939c
**Progress:** 8 of 11 tasks done (from the checkboxes in tasks.md)
**Now:** T8 done: submitExam (one transaction, scores on the server, records once) and submitExamAction (AC-6, AC-7, AC-8). psawant75 asked to build all remaining tasks in one session (one commit per task)
**Blocked on:** nothing. Local database: migration 002 not yet applied (dev:local wasn't running); the next `npm run dev:local` applies it
**Changed from the plan:** Q1 answered B: existing Live courses stay Live without an exam (R6 exception, task T1). T6: the existing canGoLive unit test's calls gained the new questionCount argument (1), assertions unchanged (signature from the approved design; test rule T3). Suggestion (not done): check-ac-tests warns that rule-only tests "no longer exist" though they do
**Next:** /build-feature exam T9
