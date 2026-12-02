# Tech design: Exam
> Status: approved v3 (psawant75, 2026-12-02) · Approver: a senior engineer, reading the top once · Builder: Claude and the developer, using the appendix
> Reader test: 4/5 core and 8/12 own questions answered from the doc · 2 blocking spots: 1 fixed, 1 moved to Decisions, 0 rejected · 11 minor: 9 fixed · round 2 on the fixes: both blocking spots clear, 0 new blocking, 4 minor: 3 fixed
> Claims verified: 10/10 confirmed · 0 corrected · 0 made assumed (the 10 claims cover 13 of the 17 Evidence rows; the other 4 are not checked)

<!-- APPROVER VIEW: everything above the Appendix. A senior engineer approves from here in about 5 minutes. -->

## In short
Today a learner finishes a course by clicking Complete on its last page. The client wants courses to end with a short exam instead.
Admins write an exam of one to five multiple-choice questions for a course; a course can't be set Live from now on without one.
After the last page the learner answers every question and submits once. That records the completion and shows their score as a percentage. There are no retakes.
Courses already Live stay Live and keep their Complete button until an admin adds an exam. Past completions, completion counts and "Completed" badges don't change.

## Decisions needed

### Business questions
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Courses that are Live today have no exam (the three seeded ones, and whatever is on the deployed demo). What happens to them? | A) The seed gets an exam for each, and other exam-less Live courses move to Draft · B) They stay Live and finish with today's Complete button until an admin adds an exam (needs an exception to coding rule R6, which says a Live course must pass every go-live rule at all times, so learners never open a broken course; recording the exception in the coding rules is the first task in `/plan-tasks`) · C) All of them go to Draft | Answered: **B**. Existing courses keep their status for learners. An admin writes an exam for each new course before setting it Live, and may add one to an existing course |
| Q2 | Learners who completed a course before it had an exam: what do they get? | A) Their completion stands, with no score; they aren't asked to sit the exam · B) They may also sit the exam once for a score | Answered: **A**, they stay completed |
| Q3 | Can an admin change the exam of a course that is Live? | A) Yes, if the changed exam is still valid; the exam can't be removed while Live; scores already given stay as they were · B) Only in Draft | Answered: **A** |
| Q4 | How is the percentage rounded? (1 of 3 is 33.33…%) | A) Whole percent, halves round up: 33%, 67% · B) One decimal: 33.3% · C) Whole percent, always round down | Answered: **A** |
| Q5 | What does the learner see after submitting, and when they come back? | A) Their score as a percentage, both times; no answers shown · B) Also right or wrong per question · C) Also the correct answers | Answered: **A** |
| Q6 | An admin saves a changed exam (Q3) while a learner has the old one open, or adds an exam to a course a learner is finishing with Complete. What happens when the learner submits? | A) The submit is refused with "This course's exam was just updated. Reload the page to see it." (or, on the Complete button, "This course now ends with an exam. Reload the page to take it."); nothing is recorded, and they answer the current exam · B) The answers are scored against the new exam if the number of questions matches, otherwise refused | Answered: **A**, because B can silently give a score for questions the learner never saw; the clash is rare and reloading costs the learner one click |

### Technical questions
| # | Question | Options and trade-offs | Recommended |
|---|---|---|---|
| TQ1 | How is an exam stored? | A) One new table of questions, one row per question, with its four options and the number of the correct one (SQL enforces at most five questions, four options and exactly one correct; "at least one" is checked by the exam rule and the go-live count) · B) A questions table plus an options table with a "correct" flag (needs extra checks for "exactly one" and "exactly four") · C) A JSON column on the course (the database can't enforce AC-2 or AC-3) | Answered: **A** |
| TQ2 | Where is the learner's score stored? | A) Two new columns on the existing completion row: questions right and questions asked, empty for completions without an exam (reuses its "once per learner" constraint) · B) A new submissions table written in the same transaction as the completion (two rows that must always agree) | Answered: **A** |

## Major changes
| Change | Why | Can it be undone? |
|---|---|---|
| Coding rule R6 ("a Live course passes every go-live rule at all times") gets a recorded exception: a course that was Live before this feature may stay Live without an exam until an admin adds one; once it has an exam, it can't lose it while Live. Recording it is the first task | Q1 | Yes: withdraw the exception once every Live course has an exam |
| New table for exam questions | AC-1 · Admin writes an exam for a course, TQ1 | Yes: the migration only adds; dropping the table removes the exams |
| Two new score columns on the completion record | AC-7 · The learner sees their score, TQ2 | Yes: nullable columns; dropping them loses only the scores |
| The go-live rule gains "has an exam" for any course set Live from now on, including an existing course set back to Draft and then Live again | AC-4 · A Live course has an exam | Yes: the rule is one function; data is untouched |
| For a course with an exam, the Complete button is replaced by the exam and the complete action refuses it; courses without an exam keep the Complete button | AC-6 · Submitting the exam completes the course, Q1 | Yes, by reverting the change; no data depends on it |
| Browser tests that set a course Live now write an exam through the admin screen first; the seed doesn't change | AC-4 · A Live course has an exam | Yes: tests are code |
| New admin screen to write a course's exam | AC-1 · Admin writes an exam for a course | Yes |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | New exam-questions table (one row per question: text, four options, the correct one), and score columns on the completion row. No existing course or completion is changed | decide: TQ1 |
| Data | Saving an exam: one transaction that locks the course, checks the whole exam and replaces the questions. Going Live also counts the questions. Submitting: one transaction that locks the Live course, scores the answers against the stored correct options and inserts the completion once. The existing complete write refuses a course that has an exam | seen: the status change and the completion write already lock and check this way |
| Domain | New rules: an exam is valid (1–5 questions, four non-empty options, one correct); a score (questions right out of asked, as a percentage); going Live also needs an exam | seen: the go-live rule takes only a page count today |
| Actions | New admin "save exam" and learner "submit exam" actions validate every field; the data functions re-check everything | seen |
| UI | Admin: an Exam section on the course page and a new exam form. Learner: after the last page, an exam step if the course has an exam, otherwise today's Complete button; the "done" page shows the score when there is one | decide: Q5 |

Learners see the exam where the Complete button was, on courses that have one, and a score afterwards. Admins get one new form. The completion record stays the one learning record, so every list and count that reads it is unchanged.

## Spikes needed
| # | Question (and why reading can't answer it) | How to try it | Expected | Time box | If yes / if no | Result |
|---|---|---|---|---|---|---|
| S1 | Does a text-array column with a "exactly four" check work through our `sql` tag on PGlite, writing a JS array in and reading one back? It depends on the driver and PGlite, not our code | In a scratch data test, create a table with an array column checked for four items, insert a four-item and a three-item array through `sql`, read the first back | The four-item insert works and reads back as an array; the three-item insert fails the check | 15 min | Yes: options are one array column as designed · No: four option columns instead (same table, same rules) | Done by the developer: yes, the four-item array stores and reads back (the three-item refusal wasn't reported back; a data test for AC-3 covers it). Options are one array column as designed |

## Risks
| Risk | What we do |
|---|---|
| The correct answers reach the learner's browser before they submit | The learner read selects question text and options only, never the correct option; scoring happens only in the submit data function (R8, R5); a data test checks the learner read has no correct-answer field |
| A course with an exam loses it, or gets a broken one, while Live | Saving an exam checks the whole exam inside its transaction and there is no "delete exam" write; going Live counts questions (R6 with its exception, R2); the database refuses bad rows (TQ1); data tests save an invalid exam on a Live course and expect a refusal |
| A learner completes a course with an exam without taking it, or takes it twice | The old complete write refuses a course that has an exam; submit inserts once with `on conflict do nothing` on the existing one-per-learner constraint (R9, R5); data tests call the old complete on an exam course, and submit twice expecting the first score kept |
+5 more risks in the appendix

Ranked by harm: the answer leak first (it can't be taken back once answers spread), then a broken Live exam, then skipping. All three are "the server decides", so each has its own data test.

## Assumptions: check these
- The learner must answer every question before submitting: the Submit button stays disabled until each has an answer, and the server refuses a partial set. If wrong, blanks count as wrong and the answer check loosens.
- An exam can be changed but never removed, in Draft or Live. If wrong, a "remove exam" button for Draft courses is added.
- Any submitted exam completes the course, even at 0%: there's no pass mark. If wrong, a pass mark is a new requirement for the client.
- An exam is saved whole from one form; nothing is stored until it's valid. If wrong, half-written exams need a "valid" flag and the check moves to going Live.
- Questions and options are plain text: a question up to 300 characters, an option up to 200, none empty; two identical options aren't refused. If wrong, the limits in the exam rule change.
- Questions and options show in the order the admin wrote them, for every learner. If wrong, a shuffle per learner and an answer mapping are added.
- The exam is a step in the course reader, not its own address, so a learner can still skip to it without reading the pages (as with Complete today). If wrong, reading progress has to be stored, which the architecture rules out today.
- A second quick submit is ignored and the learner sees the first result. If wrong, it shows an error instead.
- Setting a course back to Draft keeps its exam and scores; deleting a course deletes its exam and scores, as it deletes completions today. If wrong, deleting a course with scores is refused.
- When an admin adds an exam to a Live course, learners who completed it already stay completed with no score (Q2), and everyone else takes the exam. If wrong, the learner page needs a "sit the exam for a score" path.

## Not doing
- Moving or changing existing Live courses or completions (Q1, Q2).
- Removing an exam from a course, Draft or Live.
- Admins seeing learners' scores: not asked for.
- Showing the score in the learner's course list: not asked for.
- Pass marks, timers, retakes, shuffled questions.
- Considered, not acting: `deletePage` can still delete the last page of a Live course (the R6 known gap). It's a page bug, not an exam one.
- Considered, not acting: `updateCourseDetails` writes without a transaction; fine for a title edit, and the exam doesn't touch it.

## Changed since v1
- Q1 answered B (was recommended A): existing Live courses stay Live without an exam and keep the Complete button; nothing moves to Draft; the seed doesn't change. This needs an R6 exception, recorded as the first task. `completeCourse` and its action stay, and refuse a course that has an exam.
- Q2–Q5, TQ1 and TQ2 answered as recommended.
- Browser tests: the seeded Complete tests keep working, because the seed's Live courses stay without an exam; tests that set a course Live, and the new exam tests, write an exam through the admin screen.
- Spike S1 done: options are one array column.

## Changed since v2
- Reader test: Q6 added (an exam changed while a learner has it open); R6 explained where Q1 asks for its exception; TQ1 no longer claims SQL enforces "at least one question"; risks ranked; "an exam is never removed" and "Submit stays disabled until every question is answered" stated.
- Q6 answered A: a submit against a changed exam is refused and the learner reloads. Design approved.

---
## Appendix: builder view

### Technical decisions
| Decision | Reason | Alternatives considered |
|---|---|---|
| R6 exception wording (first task, a steering task): "A course Live before the Exam feature may stay Live without an exam; setting any course Live needs one, and an exam can't be removed from a Live course." Also in `steering/schema.md` for `courses` | Q1 B; the steering is the rule, so the exception is written there before code relies on it | Leaving R6 as is: the code would break an agreed rule silently |
| Exam data lives with courses: `saveExam` and `getExamForAdmin` in `lib/data/courses.ts`; `submitExam` and the exam read in `lib/data/learning.ts` | The two personas stay separate halves (architecture "How a request flows"), so learner code never imports an admin read (R7) | A new `lib/data/exams.ts` shared by both: mixes admin and learner reads |
| `saveExam` copies `setCourseStatus`: lock the course `for update`, call the domain rule, delete and re-insert the questions, all in one `sql.begin` | Agreed pattern for a guarded write (R2, R6) | Editing questions one at a time: many writes that can each leave the exam invalid between them |
| `completeCourse` stays for courses without an exam and refuses a course that has one, inside its transaction | Q1 B keeps the Complete button for those courses; the refusal stops a learner skipping an exam by calling the old action (R5) | Removing it: breaks the courses that stay Live without an exam |
| `canGoLive(pageCount, questionCount)`: pages checked first, then the exam, with the message "Add an exam before setting the course Live." | The existing browser test expects the pages message for a course with no pages; one rule stays next to the other (architecture "Relationships") | A separate rule function: two calls that each have to be remembered |
| New pure functions in `lib/domain/exam.ts` with `exam.test.ts`: `validateExam`, `scoreExam`, `scorePercent` | R3; copy `canGoLive` and `course.test.ts` | Scoring in SQL: can't be unit-tested |
| Store questions right and questions asked, and compute the percentage when showing it | Rounding (Q4) stays a display rule that can change without touching data | Storing the percentage: rounding fixed into the data |
| The exam is a step in `CourseReader` after the last page, rendered by a new `ExamStep` when the course has an exam; otherwise `FinishStep`'s Complete button as today. `FinishStep` keeps the "completed" panel and adds the score when there is one | `FinishStep` is the one place that decides how a course ends (architecture "Relationships") | A separate exam route: needs its own Live checks and a way to know the learner reached it |
| Admin exam form at `app/admin/courses/[id]/exam/page.tsx` with its own `loading.tsx`, a client `ExamForm` copying `components/admin/page-form.tsx` | Same shape as the page form (architecture "Patterns to copy"; every data-reading route has a `loading.tsx`) | Editing the exam inline on the course page: that page is already long |
| Steering vs code: none found. Steering and code agree; the only steering-described gap is `deletePage` (Not doing) | — | — |
| A submit carries the question ids the learner was shown; `submitExam` refuses if they aren't the course's current ids (Q6's message); `completeCourse` refuses a course that now has an exam with "This course now ends with an exam. Reload the page to take it." | `saveExam` re-inserts the questions, so any save gives new ids: a free "exam changed" marker with no extra column | A version number on the course: one more column to keep in step |

Test rules T1, T3, T4 and T6 cited below are in `.claude/rules/tests.md`.

### How each AC is met
- AC-1 · Admin writes an exam for a course: `ExamForm` → `saveExamAction` → `saveExam` stores the questions; data test "AC-1 · saves an exam and reads it back".
- AC-2 · An exam has one to five questions: `validateExam` refuses 0 and 6; the zod schema and the table's position check (1–5, unique per course) back it up; unit tests for 0, 1, 5, 6 and a data test that `saveExam` refuses 6.
- AC-3 · Each question has four options and exactly one correct: one correct option number (0–3) per question makes "exactly one" structural; four options are checked by `validateExam` and the table check; unit tests for 3 and 5 options and an out-of-range correct number.
- AC-4 · A Live course has an exam: `setCourseStatus` counts questions and calls `canGoLive(pageCount, questionCount)` whenever a course is set Live; unit test in `course.test.ts`, data test "AC-4 · refuses Live without an exam". Courses Live before this feature are the recorded R6 exception (Q1).
- AC-5 · The exam is the final screen: `CourseReader` shows `ExamStep` after the last page of a course with an exam; browser test writes an exam on a course through the admin screen, sets it Live, reads to the end as a learner and sees the questions (T6).
- AC-6 · Submitting the exam completes the course: `submitExam` inserts the completion with the score; data test "AC-6 · submitting records the completion"; data tests that a submit with stale question ids, and a Complete on a course that now has an exam, are refused and record nothing (Q6); the browser test above submits and lands on the done page.
- AC-7 · The learner sees their score: `scorePercent` (unit tests for 1/3, 2/3, 0/5, 5/5 per Q4); the done page and `FinishStep` show it; the data test makes the code produce the score from chosen answers (T1).
- AC-8 · No retakes: unique completion per learner and course plus `on conflict do nothing`; `FinishStep` shows the result, not the exam, when completed; data test submits twice with different answers and expects the first score.

### Evidence
| Claim | Where (path → name) | Verifier |
|---|---|---|
| Completions are one row per learner per course, cascade on course delete, and store no score | db/migrations/001_core.sql → course_completions | confirmed |
| Course pages are a child table of courses with a position, the shape to copy for questions | db/migrations/001_core.sql → course_pages | not checked |
| The status change locks the course and calls the go-live rule in one transaction | lib/data/courses.ts → setCourseStatus, canGoLive | confirmed |
| The go-live rule takes only a page count | lib/domain/course.ts → canGoLive | confirmed |
| The completion write locks the Live course and inserts once, taking no answers | lib/data/learning.ts → completeCourse | confirmed |
| The learner read filters to Live courses in SQL | lib/data/learning.ts → getLiveCourse | confirmed |
| The learner complete action validates the slug and calls the completion write | app/learn/actions.ts → completeCourseAction | confirmed |
| The admin status action follows persona → zod → one data call | app/admin/actions.ts → setStatusAction | not checked |
| The course reader shows the finish step on the last page | components/app/course-reader.tsx → FinishStep | confirmed |
| The finish step shows the Complete button or the completion date | components/app/finish-step.tsx → FinishStep, completeCourseAction | confirmed |
| The done page shows the completion and no score | app/learn/courses/[slug]/done/page.tsx → CourseDonePage | confirmed |
| The reader's props are built on the server page | app/learn/courses/[slug]/page.tsx → CoursePage | not checked |
| The seed has Live courses with no exam, inserted directly (not through the status change), and existing completions | db/seed/seed.mjs → COURSES, COMPLETIONS | confirmed |
| Browser tests click "Complete course" and expect the exact "add at least one page" message | e2e/lms.spec.ts → Complete course | confirmed |
| The screens browser test clicks "Complete course" | e2e/screens.spec.ts → Complete course | confirmed |
| The data-test helper sets a course Live with no exam and asserts it worked | lib/data/learning.test.ts → liveCourse | confirmed |
| The status switch shows the go-live rule's refusal reason | components/admin/status-switch.tsx → setStatusAction | not checked |

### More risks
| Risk | What we do |
|---|---|
| Browser tests that set a course Live (the "creates a course" and "reorders pages" tests in `e2e/lms.spec.ts`) fail on AC-4 | Those tests write an exam through the admin screen before going Live, as named tasks (T3, T6); the seeded Complete tests are unchanged |
| `liveCourse` in `lib/data/learning.test.ts` sets a course Live with no exam and asserts it worked | The helper saves an exam first; that's a named task change, not a test edited to pass (T3) |
| The pages-first message order changes and the "can't set Live" browser test fails | `canGoLive` checks pages before the exam (Technical decisions) |
| An admin sets an existing exam-less course back to Draft and can't set it Live again without an exam | Intended (AC-4); the refusal reason "Add an exam before setting the course Live." says what to do |
| The admin course page still says the last page ends with a Complete button | That copy changes in the admin UI task to say which ending the course has |

### Details
- Migration `db/migrations/002_exam.sql` (R12), adds only, changes no rows:
  - `exam_questions (id serial pk, course_id int not null references courses(id) on delete cascade, position int not null check (position between 1 and 5), prompt text not null, options text[] not null check (cardinality(options) = 4), correct_option int not null check (correct_option between 0 and 3), unique (course_id, position))`. Spike S1 confirmed the array column works through `sql` on PGlite.
  - `alter table course_completions add column exam_correct int, add column exam_total int`, with checks: both null or both set; `exam_total between 1 and 5`; `exam_correct between 0 and exam_total`.
  - `steering/schema.md`: rows for `exam_questions` and the two columns (null = completed with the Complete button), and the R6 exception on `courses`.
- `lib/domain/exam.ts`: `ExamQuestionInput = { prompt: string; options: [string, string, string, string]; correctOption: 0|1|2|3 }`. `validateExam(questions): RuleResult`; `scoreExam(correctOptions: number[], answers: number[]): { correct, total }`; `scorePercent(correct, total): number` (Q4).
- `lib/domain/course.ts`: `canGoLive(pageCount, questionCount)`.
- `saveExam(courseId, questions)` in `lib/data/courses.ts`: one `sql.begin`; `select … from courses where id = … for update`; `validateExam`; delete the course's questions; insert the new ones (R2, R6, R11).
- `setCourseStatus`: its locked read also counts `exam_questions`.
- `getLiveCourse`: adds `exam: { id, position, prompt, options }[]` (empty when there's none; no `correct_option`, R8) and `examCorrect`, `examTotal` from the learner's completion.
- `completeCourse`: inside its transaction, refuses when the course has any `exam_questions` (R5).
- `submitExam(slug, learnerId, answers)` in `lib/data/learning.ts`: one `sql.begin`; lock the Live course `for update` (refuse if not Live, R5, R7); read its questions with `correct_option`; refuse if it has none, if the submitted question ids differ from the current ones (Q6), or unless one answer per question, each 0–3; `scoreExam`; `insert into course_completions … on conflict (course_id, learner_id) do nothing` (R9). Data tests in `lib/data/learning.test.ts` and a new `lib/data/courses.test.ts` for `saveExam`.
- Actions: `saveExamAction(courseId, questions)` in `app/admin/actions.ts` (zod: `Id`, array of 1–5 `{ prompt, options: tuple of 4, correctOption: 0–3 }`); `submitExamAction(slug, answers)` in `app/learn/actions.ts` (zod: `Slug`, array of 1–5 `{ questionId: Id, answer: 0–3 }`) → `redirect` to the done page (R4).

### Rejected or corrected findings
- Verifier: 10 claims checked (covering 13 Evidence rows), none wrong or unclear. Nothing to correct.
- Reader, blocking: R6 wasn't explained in the approver view. Fixed in Q1 and Major changes.
- Reader, blocking: an exam edited while a learner has it open. Moved to Decisions as Q6.
- Reader, minor, fixed: TQ1 overstated what SQL enforces; claims line didn't match the Evidence count; risks unranked; exam removal unstated; partial submit in the browser; Q1 wording read as if new courses get exams automatically; seed staying exam-less now said directly; test rules now point to their file.
- Reader round 2, minor, fixed: the question-ids row was outside the Technical decisions table; no named test for Q6; Q6's message didn't fit the Complete-button case (now its own message). Rejected: the round-1 counts on the reader-test line are correct for round 1; round 2 is added after them.
- Reader, minor, rejected: "Changed since" refers to earlier versions (it's the agreed format for a revised design); Basis tags and code names in the appendix (format and builder view, explained by the template).
