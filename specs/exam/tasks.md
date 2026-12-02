# Tasks: Exam
> 11 tasks · 4 PRs · Reader: tech lead, approve order and scope
> Reader test: 3/4 core and 9/15 own questions answered from the doc (round 2: 3/4 core, 6/6 own; task size was judged, not stated, now in Closing notes) · 5 blocking spots: 5 fixed, 0 rejected · 15 minor: 13 fixed

## Plan at a glance
| # | Task | Covers | PR | Risk |
|---|---|---|---|---|
| T1 | Record the agreed exception to R6: courses Live before the exam feature may stay Live without one | — | 1 | medium |
| T2 | An exam must have one to five questions, each with four filled-in options and one correct | AC-2, AC-3 | 1 | low |
| T3 | A score is questions right out of questions asked, shown as a whole percent | AC-7 | 1 | low |
| T4 | Store a course's exam, saved whole, refusing an invalid one | AC-1, AC-2, AC-3 | 1 | high |
| T5 | Admin writes a course's exam on its own screen | AC-1 | 2 | medium |
| T6 | A course can't be set Live without an exam, and the tests that set courses Live write one first | AC-4 | 2 | medium |
| T7 | The learner's course read includes the exam questions and their score, never the correct answers | AC-5 | 3 | high |
| T8 | Submitting an exam scores it on the server and records the completion once | AC-6, AC-7, AC-8 | 3 | high |
| T9 | Learner takes the exam after the last page and submits it | AC-5, AC-6 | 4 | medium |
| T10 | The Complete action refuses a course that has an exam | AC-6 | 4 | medium |
| T11 | Learner sees their score after submitting and when they come back, with no retake | AC-7, AC-8 | 4 | low |

The rule change comes first, because every later task relies on the R6 exception. Then storage → rules → server → screens: the two pure rules (T2, T3) and the stored exam (T4) make PR 1, proven by unit and data tests before any screen exists. PR 2 gives admins the exam screen (T5) before the go-live rule (T6), because the browser tests that set a course Live need that screen to write an exam first; without this order they would fail between tasks. PR 3 is the learner's server side (read and submit), where the answer-leak and "once only" risks live, each proven by data tests. PR 4 adds the learner screens, and the old Complete action starts refusing exam courses only after the exam step exists (T9 before T10), so a learner is never left with a Complete button that refuses and no exam to take.

Tasks are built in number order; each one builds on the one before. The feature reaches the demo site as a whole after review (by /deploy-demo), not one PR at a time. Between PR 2 and PR 4 a course with an exam still ends with the Complete button, as today; only the local and test databases see that state. The seed doesn't change: its Live courses stay without an exam, and browser tests that need an exam course write one through the admin screen. Rule IDs (R2–R12) are the coding rules in the steering; "test rule T3" in T6 means the tests rule that forbids changing an existing test to make a new one pass, not task T3.

---
### T1 · Record the agreed exception to R6: courses Live before the exam feature may stay Live without one
**What changes**
- Steering: record the exception to R6 in the coding rules, in this wording: "A course Live before the Exam feature may stay Live without an exam; setting any course Live needs one, and an exam can't be removed from a Live course." Why: the client chose to keep today's Live courses live for learners (tech design Q1, answer B). Until: every Live course has an exam; then the exception is withdrawn.
- Steering: the same exception noted in the schema meanings for the courses table.
**Works when:** the coding rules and schema meanings carry the quoted wording, and a lead has approved it.
**Reviewer checks:** the wording allows only what was agreed (old Live courses keep their status; nothing new goes Live without an exam; a Live exam can't be removed), no wider (R6).
**Needs a person:** a lead approves the wording of a team rule change; this task has no test.
- [x] done

### T2 · An exam must have one to five questions, each with four filled-in options and one correct
**What changes**
- Domain: a rule that accepts an exam of one to five questions, each with a question of up to 300 characters, exactly four non-empty options of up to 200 characters and one correct option, and gives a reason otherwise. Each question carries a single "correct option" number from the four, so zero or two correct options can't be expressed; the rule checks that number is one of the four.
**Works when:** the rule's unit tests pass for 0, 1, 5 and 6 questions; for 3 and 5 options; for an empty option and an over-long question; and for a correct-option number outside the four.
**Reviewer checks:** the limits match AC-2, AC-3 and the tech design's assumptions exactly, and two identical options are not refused (R3).
- [x] done

### T3 · A score is questions right out of questions asked, shown as a whole percent
**What changes**
- Domain: a rule that counts the answers equal to each question's correct option, and a rule that turns right-out-of-asked into a whole percent with halves rounding up (tech design Q4).
**Works when:** the unit tests show 1 of 3 as 33%, 2 of 3 as 67%, 0 of 5 as 0% and 5 of 5 as 100%, and the count gives 2 for three answers of which two equal the correct option.
**Reviewer checks:** every question weighs the same and the rounding is halves-up, not round-down (R3).
- [x] done

### T4 · Store a course's exam, saved whole, refusing an invalid one
**What changes**
- Database: a new exam-questions table (one row per question: position 1 to 5, the question, four options, the number of the correct one), and two nullable score columns on the completion record (questions right, questions asked; null means completed with the Complete button; filled from T8). No existing course or completion row changes.
- Backend: save a course's whole exam in one transaction that locks the course, checks the exam with the T2 rule and replaces any previous questions; works on Draft and Live courses. There is no "delete exam" write, and the save can't store zero questions (T2's one-to-five rule), so this is what keeps a Live exam from being removed. An admin read returns a course's exam with its correct options.
**Works when:** the data tests show an exam saved and read back as written (AC-1); an exam of six questions, or a question with a correct-option number outside the four, refused with the rule's reason and nothing stored; an empty or invalid save on a Live course with an exam refused and the old exam kept; an exam saved on a Live course that had none (an old course under the T1 exception). These tests also cover an empty exam sent through the T5 action, since the action only passes it on.
**Reviewer checks:** the course is locked before the check, and the check runs inside the same transaction as the write (R2, R6 with the T1 exception). The migration only adds, and its meanings are in the schema steering (R12).
**Needs a person:** the new table and columns mean running a database migration; check what it adds before saying yes.
- [x] done

### T5 · Admin writes a course's exam on its own screen
**What changes**
- Backend: an admin "save exam" action that checks every field before calling the T4 save.
- UI: an Exam section on the admin course page (says whether the course has an exam, links to write or change it), and a new exam screen with one to five questions, four options each and one marked correct; it shows the refusal reason when the save is refused. The course page's copy about how a course ends now says which ending the course has: an exam, or the Complete button.
**Works when:** a browser test opens a course as admin, writes a two-question exam, saves, and sees the Exam section say the course has an exam; reopening the exam screen shows the questions as written.
**Reviewer checks:** only an admin can reach the screen and the action, and the action validates every argument before its one data call (R4).
- [x] done

### T6 · A course can't be set Live without an exam, and the tests that set courses Live write one first
**What changes**
- Domain: the go-live rule also needs at least one exam question, checked after the pages, with the reason "Add an exam before setting the course Live."
- Backend: setting a course Live counts its exam questions inside the existing locked check, including an existing course set back to Draft and then Live again.
- Tests: the data-test helper that sets a course Live saves an exam first, and the browser tests that create a course and that reorder pages write an exam through the T5 screen before going Live. These are changes this task names, not tests edited to pass. Seeded courses and the seeded Complete tests are unchanged.
- An old Live course without an exam keeps the T1 exception only while it stays Live: once set to Draft it needs an exam to go Live again. The approved tech design agreed this (its Major changes row on the go-live rule, and its More risks row calling it intended); the refusal reason tells the admin what to do.
**Works when:** the unit test shows the rule refusing a course with pages and no exam, and still giving the pages reason first for a course with neither; the data tests show a course without an exam refused when set Live (AC-4), a Live course without an exam set to Draft and then refused when set Live again, and a course with an exam set Live; the full browser suite passes.
**Reviewer checks:** the order of the two reasons keeps the existing "add at least one page" browser test passing, and the changed tests still assert what they asserted before (R3, R6, test rule T3).
- [x] done

### T7 · The learner's course read includes the exam questions and their score, never the correct answers
**What changes**
- Backend: the learner's read of a Live course adds its exam questions and options, in the order the admin wrote them, without the correct option; an empty list when the course has no exam. It also returns the learner's questions right and questions asked from their completion, empty when they have none or completed with the Complete button.
**Works when:** the data tests show a Live course's exam read back in order with no correct-answer field on any question; a course without an exam read back with an empty exam; a learner whose completion holds 2 of 3 (written by the test, since submitting comes in T8) read back with 2 and 3; and a Draft course still not found.
**Reviewer checks:** the correct option is left out in the query itself, so it can never reach the learner's browser (R8, R7).
**Needs a person:** this decides what learners can see; the reviewer confirms no correct-option field is among the fields the read returns.
- [x] done

### T8 · Submitting an exam scores it on the server and records the completion once
**What changes**
- Backend: a learner "submit exam" action that checks every field, and a submit in one transaction that locks the Live course, scores the answers against the stored correct options with the T3 rule, and records the completion with questions right and questions asked. It refuses a course that isn't Live or has no exam, an answer set that misses a question or has an answer outside the four, and question ids that aren't the course's current ones (with the message "This course's exam was just updated. Reload the page to see it."). A second submit is ignored and the first score stands.
**Works when:** the data tests show a learner's chosen answers (2 of 3 right) recorded as a completion with 2 of 3 (AC-6, AC-7); a second submit with different answers keeping 2 of 3 (AC-8); and a stale-ids submit, a partial submit and a submit on a Draft course each refused with nothing recorded.
**Reviewer checks:** the score comes from the stored correct options inside the transaction, never from the browser, and "once" is the existing database constraint handled on purpose (R5, R2, R9).
- [x] done

### T9 · Learner takes the exam after the last page and submits it
**What changes**
- UI: in the course reader, after the last page of a course with an exam, an exam step shows each question with its four options; Submit stays disabled until every question has an answer; a refused submit shows its reason. Courses without an exam keep today's Complete button.
**Works when:** a browser test writes an exam on a course through the admin screen, sets it Live, reads to the end as a learner, sees the questions as the final screen (AC-5), answers each, submits and lands on the done page (AC-6). The seeded Complete browser tests still pass.
**Reviewer checks:** the exam step's props carry no correct answers, only what the T7 read returns (R8); the disabled Submit isn't the check, T8's partial-submit data test is (R5).
- [x] done

### T10 · The Complete action refuses a course that has an exam
**What changes**
- Backend: completing a course with the Complete button, inside its existing transaction, refuses a course that has an exam with "This course now ends with an exam. Reload the page to take it." Courses without an exam complete as today. The reader shows this reason on the Complete button, as it shows other refusals.
**Works when:** the data tests show Complete on a course with an exam refused with that message and nothing recorded (AC-6), and Complete on a Live course without an exam still recorded.
**Reviewer checks:** the check reads the exam inside the same transaction that locks the course, so a learner can't skip an exam by calling the old action (R5, R2). The message showing on the Complete button is judged by hand: no browser test reaches it, because it needs an admin save during a learner's visit.
- [x] done

### T11 · Learner sees their score after submitting and when they come back, with no retake
**What changes**
- UI: the done page and the reader's finish step show the score as a whole percent when there is one; a learner who already completed sees their result instead of the exam. Completions made with the Complete button show no score, as today, including a learner who completed before an admin added an exam to the course: they stay completed, see no score and aren't offered the exam (tech design Q2).
**Works when:** a browser test submits answers with 2 of 3 right and sees 67% on the done page (AC-7); going back to the course's last page shows 67% and no exam or Submit button (AC-8).
**Reviewer checks:** the percentage is computed from the stored right and asked counts with the T3 rule, and no right or wrong per question is shown (tech design Q5; R3).
- [x] done

## Closing notes
- Size: each task is one behaviour. T5 (the admin action and screen) and T6 (the rule plus the tests it breaks) are the largest, each still about one layer's worth plus its tests.
- Not changed (reader round 2, minor): a separate unit test for "every question weighs the same"; T3's count test and its 1-of-3 and 2-of-3 cases already show it.
- Rejected (reader round 1, minor): splitting T6's test changes into their own task. The go-live rule breaks those tests the moment it lands, so the rule and the tests that set a course Live have to change in the same task to keep the suite passing.
