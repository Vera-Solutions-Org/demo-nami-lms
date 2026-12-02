# Tasks: Exam
> 13 tasks · 5 PRs · Reader: tech lead, approve order and scope · T12–T13 added from review 1 (accepted findings, `specs/exam/review.md`)
> Reader test: 4/4 core and 8/10 own questions answered from the doc · 11 blocking spots: 9 fixed, 2 rejected · 16 minor: 12 fixed
> Key: AC-n are in the acceptance criteria; Qn and "Q1 A" are the tech design's answered questions; Rn are the coding rules; "test rule T3" is in the test rules. Risk: **high** = decides who may do or see something, or changes the database; **medium** = a new screen or action over a rule that's already tested; **low** = a pure rule or a screen that only hides.

## Plan at a glance
| # | Task | Covers | PR | Risk |
|---|---|---|---|---|
| T1 | An exam must have one to five questions, each with four answers and exactly one correct | AC-2, AC-3 | 1 | low |
| T2 | Store a course's exam: the admin saves the whole exam at once and reads it back | AC-1, AC-2, AC-3 | 1 | high |
| T3 | Today's "Complete course" can't be used to skip a course's exam | AC-5 (can't be bypassed) | 1 | high |
| T4 | Admin writes a course's exam on its own page, reached from the course's edit page | AC-1 | 2 | medium |
| T5 | A course can't be set Live without an exam | AC-4 | 2 | high |
| T6 | Admin removes the exam from a Draft course; refused on a Live course | AC-4 | 2 | medium |
| T7 | A score is right-out-of-total as a whole-number percentage, with every question answered | AC-6, AC-7 | 3 | low |
| T8 | The learner's read of a Live course carries its exam, without the correct answers | AC-5 | 3 | high |
| T9 | Submitting answers scores them and records the completion with the score, once | AC-6, AC-7, AC-8 | 3 | high |
| T10 | Learner takes the exam after the last page and sees their score | AC-5, AC-6, AC-7 | 4 | medium |
| T11 | A learner who has submitted comes back to their score, never to the exam | AC-8 | 4 | low |
| T12 | The phone screenshot run takes the exam again and keeps its course-complete shot (review finding 1) | AC-5, AC-7 | 5 | low |
| T13 | Scoring refuses an exam with no questions, so a percentage is never worked out of zero (review finding 2) | AC-7 | 5 | low |

Tasks are built in this order; each needs the ones before it. PR 1 is the exam's rule, its storage and closing the old way around it: T3 comes before any screen can create an exam, so from PR 1 on nobody can skip an exam. PR 2 is the admin side: the form (T4) comes before the go-live rule (T5) because existing browser tests that set a course Live must write an exam through that form first, and removing an exam (T6) uses the go-live rule's reason. PR 3 is the learner's server side, where the score, the hidden correct answers and "only once" are decided, proven by data tests. PR 4 is the learner's screens. Between PR 2 and PR 4, a Live course that gets an exam can't be completed yet, so **the demo is deployed only after PR 4** (a person deploys; see Notes).

---
### T1 · An exam must have one to five questions, each with four answers and exactly one correct
**What changes**
- Domain: a new rule that accepts an exam of one to five questions, each with four answers and exactly one marked correct, and gives a reason otherwise. It also refuses blank text, text over 500 characters, and two answers to one question with the same text (ignoring case and spaces at either end), as the tech design's assumptions say.
**Works when:** the rule's unit tests pass for one and five questions (accepted), and for zero and six questions, a question with three or five answers, none or two correct, a blank answer, a 501-character question and two answers "Yes" and " yes " (each refused with its own reason).
**Reviewer checks:** the limits match AC-2 · An exam has one to five questions and AC-3 · Each question has four options and exactly one correct exactly, and the rule is a pure function with no database (R3). This task proves the rule; T2 proves the server enforces it.
- [x] done

### T2 · Store a course's exam: the admin saves the whole exam at once and reads it back
**What changes**
- Database: a new migration adding a table of exam questions per course and a table of four answers per question, where the database allows at most one correct answer per question; and two empty score columns on course completions (right and total, both empty for completions from before exams). Existing rows don't change. The new tables' and columns' meanings go in the schema steering doc in the same change.
- Backend: the admin saves a course's whole exam in one transaction that locks the course first, so two saves can't overlap, checks it with the T1 rule, and replaces any exam the course had. The admin can read a course's exam back, and the admin's course read gains its question count.
**Works when:** the data tests show a saved two-question exam reads back with the same questions and answers in the same order, the right answer marked and a question count of 2 (AC-1 · Admin writes an exam for a course); saving again replaces it; and an exam with no questions, six questions, three answers or two correct answers is refused with the rule's reason and nothing is stored (AC-2, AC-3).
**Reviewer checks:** the course is locked before the check and the save is one transaction (R2); the save calls the T1 rule rather than re-deciding it (R3); the migration only adds, is the next numbered file, and the schema doc says what each new table and column means (R12).
**Needs a person:** this is the feature's one migration. The data tests build their own in-memory database with every migration, so they need no yes. Someone says yes before it runs on the local development database; check that it only adds tables and empty columns.
- [x] done

### T3 · Today's "Complete course" can't be used to skip a course's exam
**What changes**
- Backend: completing a course without the exam is refused for a course that has one, checked under the lock it already takes, with "This course now ends with an exam. Reload to take it." Nothing is recorded. Courses without an exam complete as they do today (Q1 A).
- UI, learner: the "Complete course" button shows that reason on the step instead of moving on. The completion now answers with a reason instead of only yes or no, so the button has to show it; this is the smallest change that does.
**Works when:** a data test calls the old completion on a Live course with an exam and gets the refusal with no completion recorded; the existing data and browser tests for completing a course without an exam still pass.
**Reviewer checks:** the exam check is inside the same transaction and lock as today's Live check, so it can't be raced (R5, R2). The message on the button is checked by hand, because it only shows if an admin adds an exam while the learner is on the last page, which no browser test sets up: open a seeded Live course's last page as a learner, save an exam on it in another window as the admin (once T4 exists, or with the data function before), then click "Complete course". This is the riskiest task: the old path is the one existing way around the exam.
- [x] done

### T4 · Admin writes a course's exam on its own page, reached from the course's edit page
**What changes**
- UI, admin: an "Exam" section on the course's edit page showing the number of questions (or "No exam yet") and an "Edit exam" link to a new exam page with a loading state. The exam page has a form for one to five questions, each with four answer boxes and a choice of which one is correct, copying the page form. A refused save shows the rule's reason on the form.
- UI, admin: the edit page's line about the last page ending with a Complete button now says the course ends with its exam, or with a Complete button while it has none.
- Actions: an admin-only save action that validates the input's shape and calls the T2 save.
**Works when:** a new browser test, as the admin, creates a Draft course, follows "Edit exam" from its edit page, writes a two-question exam, saves, and is back on the edit page seeing "2 questions" and the line saying the course ends with its exam; opening the exam page again shows what was saved.
**Reviewer checks:** the action checks the admin persona, validates every argument, then makes one data call (R4); the form only helps, and an invalid exam sent straight to the action is still refused by the server (R5). The exam page's loading state is checked by hand.
- [x] done

### T5 · A course can't be set Live without an exam
**What changes**
- Domain: the go-live rule also needs at least one exam question. It checks pages first, so a course with no pages still gets today's "Add at least one page…" message.
- Backend: setting a course Live counts its exam questions under the same lock it already takes.
- Test setup: the data-test helper that sets a course Live first saves a one-question exam, and the two browser tests that set a course Live ("creates a course…" and "reorders pages…") write an exam through the T4 page first. What each existing test asserts doesn't change. These setup edits are in this task, not their own, because the new rule makes those tests fail until they add an exam.
- Demo data: unchanged. The three seeded Live courses stay Live without an exam and keep the "Complete course" button (Q1 A).
**Works when:** the go-live unit tests show a course with pages and no exam is refused with the exam reason, and a course with no pages still gets the pages reason; a data test sets a course with pages but no exam Live and sees it refused and still Draft (AC-4 · A Live course has an exam); every existing test passes with only its setup changed.
**Reviewer checks:** the existing tests changed only their setup, never their assertions (test rule T3); the count is read under the status change's lock (R2, R6).
**Needs a person:** this changes setup in existing data and browser tests, worth a look. The tech design also asks for the R6 exception for the three courses already Live without an exam (Q1 A) to be in the coding rules before building starts; the eng leads add it. This is the task that depends on it.
- [x] done

### T6 · Admin removes the exam from a Draft course; refused on a Live course
**What changes**
- Backend: remove a course's exam in one transaction that locks the course first; on a Live course it's refused with the go-live rule's reason and nothing is removed.
- UI, admin: a "Remove exam" button in the Exam section, asking for confirmation first, copying how a page is deleted today. A refusal shows as an error.
- Actions: an admin-only remove action.
**Works when:** the data tests show a Draft course's exam is removed, and removing a Live course's exam is refused with the exam reason while its questions are still there; the T4 browser test goes on to remove the Draft course's exam, confirm, and see "No exam yet".
**Reviewer checks:** the go-live rule is re-run inside the remove's transaction, so a Live course can never lose its exam (R6, R2); the action is admin-only and thin (R4).
- [x] done

### T7 · A score is right-out-of-total as a whole-number percentage, with every question answered
**What changes**
- Domain: a new rule that checks a learner's answers against an exam's questions, refusing a missing answer, two answers to one question, or an answer that isn't one of that question's own answers (Q6), and otherwise counts how many are right out of how many.
- Domain: a new rule that turns right-out-of-total into a percentage rounded to the nearest whole number (Q5).
**Works when:** the unit tests pass for 0 of 1 (0%), 1 of 3 (33%), 2 of 3 (67%) and 5 of 5 (100%), and for each of the three refusals.
**Reviewer checks:** every question weighs the same and rounding is to nearest, not down (AC-7 · The learner sees their score, Q5); scoring lives only here, so the server can't re-decide it elsewhere (R3).
- [x] done

### T8 · The learner's read of a Live course carries its exam, without the correct answers
**What changes**
- Backend: the learner's read of a Live course also returns the exam's questions and answers in the order the admin wrote them, with only their ids and text, never which answer is correct. It also returns the learner's score (right and total) when they have one, and none for a completion from before the exam (Q2 A).
**Works when:** a data test reads a Live course with a two-question exam as a learner and gets both questions and their four answers in order, with no field anywhere saying which answer is correct, and no score yet; a Draft course with an exam is still not found.
**Reviewer checks:** the query never selects the correct-answer column, so it can't reach a browser by mistake later (R8); the Live filter stays in the SQL (R7).
**Needs a person:** this decides what a learner can see before they submit. Read the query, not just the test.
- [x] done

### T9 · Submitting answers scores them and records the completion with the score, once
**What changes**
- Backend: submit a learner's answers in one transaction that locks the Live course first. A learner who has already completed gets their stored score back and nothing changes. Otherwise the answers are scored with the T7 rule, and the completion and score are recorded together, with a second submit ignored by the database's one-completion-per-learner constraint. Answers whose ids no longer belong to the exam are refused with "This exam has changed. Reload to see the new version." A Draft or missing course is refused as not found.
**Works when:** the data tests show:
- 2 right out of 3 records a completion with that score, and the T8 read then returns it (AC-6 · Submitting the exam completes the course, AC-7 · The learner sees their score).
- A second submit with different answers returns the first score, and there's still one completion (AC-8 · No retakes).
- A missing answer is refused and nothing is recorded (Q6).
- Answers sent after the admin re-saved the exam are refused with the "exam has changed" reason.
- A Draft course is refused.
- A learner who completed before the course had an exam gets no score and nothing is stored (Q2 A). That state arises only on a course that was Live before exams existed (Q1 A), and the test helper can't set a course Live without an exam any more, so the test's setup builds it directly: a Live course and a completion inserted, then the exam saved.
**Reviewer checks:** "once" is the database constraint with the conflict handled on purpose, not a check in code (R9); the already-completed check comes first, under the lock (R2); the server scores, the browser only sends ids (R5); Live only (R7).
**Needs a person:** this decides who gets a completion and which score stands. Worth a second look at the order of the checks inside the transaction.
- [x] done

### T10 · Learner takes the exam after the last page and sees their score
**What changes**
- UI, learner: on a course with an exam, Next on the last page opens an exam step, and the page counter reads "Exam". Each question has one choice of four; Submit is enabled once every question has an answer. A refusal (for example "This exam has changed…") shows on the step.
- UI, learner: after submitting, the learner lands on the course-complete screen, which now shows "Your score: N%" under the completion date when there's a score.
- Actions: a learner-only submit action that validates the answers' shape, calls the T9 submit and goes to the course-complete screen.
- Courses without an exam keep today's last page and button.
**Works when:** a new browser test, as the admin, creates a course with one page and a two-question exam and sets it Live; as a learner, reads to the end, presses Next and sees the counter read "Exam" with Submit disabled; answers one question (still disabled), then the other, getting one of two right; submits and sees "Your score: 50%" (AC-5 · The exam is the final screen).
**Reviewer checks:** the reader's props are built on the server from question and answer ids and text only, with nothing that says which answer is correct (R8); the action is learner-only and thin (R4). The refusal message on the step is checked by hand: the data test in T9 proves the refusal, and no browser test changes the exam mid-attempt.
- [x] done

### T11 · A learner who has submitted comes back to their score, never to the exam
**What changes**
- UI, learner: a learner who has completed a course with an exam sees the completed state on the last step, not the exam, and the course-complete screen shows the same score each time.
**Works when:** the T10 browser test goes on (same PR): the learner opens the course again, reads to the last page and sees no exam and no Submit button, and the course-complete screen still shows "Your score: 50%" (AC-8 · No retakes).
**Reviewer checks:** this screen only hides the exam; "no retakes" itself is proven by T9's data test, where a second submit keeps the first score (R5).
- [x] done

### T12 · The phone screenshot run takes the exam again and keeps its course-complete shot (review finding 1)
**What changes**
- Tests: the phone run of the screenshot spec no longer skips the end of the course when it ends with an exam. It answers the exam, submits, waits for the course-complete screen and takes its course-complete shot again, as it did before T5. The skip added in T5 goes.
**Works when:** `npm run test:e2e` passes and the phone run saves the course-complete shot again, showing the score (AC-5 · The exam is the final screen, AC-7 · The learner sees their score).
**Reviewer checks:** the phone run's coverage is back to what it was before T5, plus the exam (test rule T3); nothing else in the spec changes.
- [ ] done

### T13 · Scoring refuses an exam with no questions, so a percentage is never worked out of zero (review finding 2)
**What changes**
- Domain: the scoring rule refuses an exam with no questions, with the "This exam has changed. Reload to see the new version." reason, so the percentage is never worked out of zero.
- Backend: the submit relies on that rule and drops its own "no questions" check.
**Works when:** a new unit test shows that scoring an exam with no questions is refused with that reason, and the existing data test for a Live course whose exam is gone still passes (AC-7 · The learner sees their score).
**Reviewer checks:** the decision is in the domain rule only (R3); the data layer just calls it.
- [ ] done

---
## Notes
- **Not in this plan** (from the tech design's Not doing list): retakes or a reset button, an admin view of learners' scores, showing which answers were right or wrong, fixing page deletion on Live courses, and changing the demo people's email domain.
- **Demo data:** no task changes it (see T5), so the existing "Complete course" browser test is unchanged.
- **New tests' data:** the new data tests create their own people and courses (test rule T4); the new browser tests create their courses through the admin screens (test rule T6).
- **Deploy:** not planned here. The T2 migration must run on the deployed demo before or with the first deploy of any of this work, and that deploy waits until PR 4 is merged (see the plan's order). PRs 1 to 3 each say so in their description: "Don't deploy until PR 4 merges. After PR 2, a Live course given an exam (for example one of the three seeded ones) can't be completed until PR 4."
- **Reader test, rejected:**
  - Splitting T5 into "rule" and "test setup". The setup edits can't be a later task: the new rule makes those tests fail until they add an exam, and a task must leave every test passing.
  - Splitting T3's button message into its own task. The message is forced by T3's backend change (the completion now answers with a reason), and no browser test can set up the race that shows it, so a separate task would have no test at its end. It's checked by hand instead.
