# Tech design: Exam
> Status: approved v2 (approved by Claude (dry run 1), 2026-12-02) · Reader: tech lead, reading once to approve
> Reader test: 5/5 core and 8/13 own questions answered from the doc · 6 blocking spots: 6 fixed, 0 moved to Questions, 0 rejected · 23 minor: 12 fixed
> Sources: needs N1–N6 in `specs/exam/one-pager.md` · acceptance criteria AC-1 to AC-8 in `specs/exam/acceptance-criteria.md` · coding rules R1–R12 in `steering/coding-rules.md` · test rules T1–T6 in `.claude/rules/tests.md`

## In short
Today a learner finishes a course by clicking "Complete course" on its last page. With this change, an admin writes a short exam for each course: one to five questions, each with four answers and one of them correct. From now on a course can't be set Live without one; what happens to the courses already Live without an exam is Q1. The learner takes the exam after the last page. Submitting it records their completion and shows their score as a percentage, and they can't take it again. Reading pages, the course lists and the admin's completion counts work as they do today.

## Questions for you
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | The three courses that are Live today have no exam, and learners have completed them. What happens to those courses when this ships? | A) They stay Live and keep today's "Complete course" button until an admin adds an exam. Once a course has an exam, the exam replaces the button. · B) They move to Draft until an admin writes an exam. Learners can't open them in the meantime, and their "Completed" badges for them are hidden. · C) We write exams for them into the demo data, so every Live course has one from day one. | A, because nobody loses access, and the demo data keeps these courses without an exam on purpose so an admin can write one in front of the workshop. What A costs: "every Live course has an exam" (N1) then holds only for courses set Live from now on. If one of the three goes back to Draft, it can't go Live again without an exam. Choosing A also approves an exception to R6 ("a Live course always passes the go-live rules, after every write") for these courses until each gets its exam. @eng-leads adds that exception to `steering/coding-rules.md` before building starts. |
| Q2 | Learners who completed a course before it had an exam: what do they see, and may they take the exam? | A) Their completion stands. They see "Completed on" and the date, with no score, and the exam isn't offered. · B) Their completion stands, and they may take the exam once for a score. | A, because retakes aren't allowed (N6) and their completion is already the learning record |
| Q3 | Is there a pass mark? | A) No: any score, even 0%, completes the course, as the spec says · B) Yes: below a pass mark the course isn't completed | A, because the spec says submitting completes the course (AC-6 · Submitting the exam completes the course), and with no retakes a learner who failed would be stuck for good |
| Q4 | What does the learner see after submitting, and when they come back later? | A) Their score only, on the "course complete" screen, the same each time · B) Their score, plus which of their answers were right or wrong | A, because the spec asks only for the score (AC-7 · The learner sees their score), and B means storing every answer and showing the correct ones |
| Q5 | How is the percentage rounded? With three questions, one right is 33.33…% | A) To the nearest whole number: 1 of 3 shows 33%, 2 of 3 shows 67% · B) One decimal: 33.3% · C) Always down: 2 of 3 shows 66% | A, because whole numbers are easiest to read and nearest is what people expect |
| Q6 | Must the learner answer every question before submitting? | A) Yes: Submit works only when every question has an answer · B) No: an unanswered question counts as wrong | A, because the spec says "one answer per question" (AC-6 · Submitting the exam completes the course), and an accidental early submit can't be undone |
| Q7 | May an admin change a course's exam after learners have taken it? | A) Yes, at any time. Scores already given stay as they were. · B) No: the exam is locked once anyone has submitted it | A, because admins can fix a typo or a wrong answer, and nobody's recorded score changes. Learners who took the old version keep their old score. A learner who is partway through the exam when an admin saves any change, even a typo fix, is asked to reload and answer again. |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | New: a course's exam questions, and four answers for each question, one marked correct. A course's completion also stores how many questions the learner got right out of how many. Completions from before the exam have no score. (AC-1 · Admin writes an exam for a course, AC-7 · The learner sees their score) | seen: completions are already one per learner per course |
| Data | Admin: save a course's whole exam in one go, and remove it from a Draft course. Learner: read a Live course's exam without the correct answers. Submit: check the answers, score them and record the completion and score together, once only. Completing without the exam is refused for a course that has one. (AC-6 · Submitting the exam completes the course, AC-8 · No retakes) | seen: completing a course already locks the course, checks it's Live and records once |
| Domain | New rules: an exam has one to five questions, each with four answers, exactly one correct (AC-2 · An exam has one to five questions, AC-3 · Each question has four options and exactly one correct). The go-live check also needs an exam (AC-4 · A Live course has an exam). Scoring turns "right out of total" into a percentage. | seen: the go-live check is one rule today, with its own tests |
| Actions | Admin: save or remove an exam, admins only. Learner: submit one answer per question, learners only. The server re-checks every rule; nothing trusts the browser. | seen |
| UI, admin | An "Exam" section on the course's edit page, with a form to write the questions and answers. Setting a course Live without an exam shows the go-live reason, the same way a course with no pages does today. | assumed: the form's layout is new; it copies the existing page form |
| UI, learner | After the last page, "Next" leads to the exam (AC-5 · The exam is the final screen). Submitting goes to the "course complete" screen, which now shows the score. Coming back shows the same screen, not the exam. Courses without an exam (Q1) and earlier completers (Q2) see today's screens. | decide: Q4 |
| Demo data and browser tests | Browser tests and data tests that set a course Live now add an exam first. If the three Live courses keep today's button, their tests are unchanged. | decide: Q1 |

For learners, the only new screens are the exam and the score. Everything before the last page is the same. For admins, there's one new section per course, and one new reason a course can't go Live. In the code, the work is a new migration, a new domain rule file, new functions in the existing admin and learner data files, and changes to the course reader's last step.

## Risks
| Risk | What we do |
|---|---|
| A learner skips the exam by calling the old "complete course" action directly from the browser | The data function that records a completion refuses a course that has an exam (R5). A data test calls it on a course with an exam and expects a refusal. |
| The correct answers reach the learner's browser before they submit | The learner's exam read never selects which answer is correct, and the exam screen gets only question and answer text and ids (R8). Scoring happens on the server only (R3, R5). A data test checks the learner read has no correct-answer field. |
| A double click, or coming back later, gives a second attempt or a different score | One completion per learner per course is a database constraint. A second submit is ignored and the first score is kept (R9, AC-8 · No retakes). A data test submits twice with different answers and expects the first score. |
+5 more risks in the appendix

Riskiest to build, of all eight risks: skipping the exam. Today's "complete course" path stays in the code for courses without an exam (Q1 A), so it's the one way around the new rule that already exists, and a learner can call it from the browser. The three above are all "the server decides, not the screen", so each has its own data test. Riskiest for existing data: the Live courses without an exam (Q1).

## Assumptions: check these
- An admin writes and saves the whole exam at once, and only a complete exam (one to five questions, each with four answers and one correct) can be saved. A half-written exam can't be saved for later. If wrong, a "draft exam" state is needed, checked only at go-live.
- Questions and answers are plain text, up to 500 characters each, not formatted text. If wrong, the rich-text editor and its sanitiser are added to the exam form (R10).
- An answer can't be blank, and two answers to the same question can't have the same text (ignoring case and spaces at either end). If wrong, the exam rule is loosened.
- Questions and answers show in the order the admin wrote them, the same for every learner. If wrong, a shuffle is added to the learner's exam read.
- The exam is reached the way pages are today: page by page with Next, so a learner can't jump straight to it. If wrong, the reader needs a way to jump to the exam.
- If a learner is on the exam while an admin changes it, their submit is refused with "This exam has changed. Reload to see the new version." If wrong, the old exam has to be kept so their answers can be scored against it.
- If a learner is on a course's "Complete course" button when an admin adds an exam to it, clicking it shows "This course now ends with an exam. Reload to take it." and records nothing. A Draft or missing course shows "not found", as it does today (R7). If wrong, only the message changes.
- A learner who has already submitted always gets their first score back, even if they send answers again after the exam changed. A learner who completed before the exam (Q2) and sends answers directly gets the "course complete" screen with no score, and nothing is stored. If wrong, the second submit shows the "exam has changed" message instead.
- The migration only adds: two new tables and two empty columns on completions. Existing rows don't change. While building, it runs on the local database only, after a person says yes. It reaches the deployed demo only when a person deploys, which this design doesn't cover; the migration has to run before or with that deploy, because the new learner read needs the new tables. If wrong (for example, the demo must get exams on a set date), a deploy step is planned separately.
- An admin can't remove the exam from a Live course. Doing so shows the go-live reason, as R6 requires. If wrong, removing it would also move the course to Draft.
- A learner's score follows the same visibility as their completion today: if the course goes back to Draft, they can't see it (R7). If wrong, the learner's course list needs a separate "my results" read.
- The edit page's line "The last page ends with a Complete button" is reworded to say the course ends with its exam, or with a Complete button while it has none.

## Not doing
- Out of scope in the spec: none stated by the client.
- Retakes, and an admin "reset this learner's exam" button (N6).
- An admin view of each learner's score. Not asked for. Admins keep today's completion counts.
- Showing which answers were right or wrong (Q4 A).
- Considered, not acting: `deletePage` lets an admin delete the last page of a Live course (the known R6 gap). The new exam writes don't copy it, but fixing page deletion isn't part of this feature.
- Considered, not acting: the demo data's people use `@launchpadworks.example` emails, while the project rules say `@example.org`. Both are fictional. Changing it would break the browser tests, so it belongs in its own change.

## Changed since v1
- All questions answered as recommended: Q1 A (today's Live courses stay Live with the Complete button until they get an exam), Q2 A (earlier completers keep their completion, no score, no exam), Q3 A (no pass mark), Q4 A (score only), Q5 A (nearest whole number), Q6 A (every question must be answered), Q7 A (exams editable any time; recorded scores don't change).
- Approved by Claude (dry run 1), 2026-12-02.
- Open: the R6 exception for Q1 A isn't in `steering/coding-rules.md` yet. @eng-leads adds it before building starts; it wasn't added in this session.

---
## Appendix: for Claude and deep readers

### Evidence
| Claim | Where (path → name) |
|---|---|
| Completions are one row per learner per course, enforced by a unique constraint, deleted with the course | db/migrations/001_core.sql → course_completions |
| Recording a completion locks the Live course and inserts once (`on conflict do nothing`), all in one transaction | lib/data/learning.ts → completeCourse |
| The learner read filters to Live courses in SQL and returns pages and `completedAt` | lib/data/learning.ts → getLiveCourse |
| The go-live rule checks only for at least one page today | lib/domain/course.ts → canGoLive |
| The go-live rule runs only when a course's status is set to Live, under a `for update` lock | lib/data/courses.ts → setCourseStatus |
| Deleting a page never re-checks the go-live rule | lib/data/courses.ts → deletePage |
| The admin reads repeat the completion-count subquery | lib/data/courses.ts → listCoursesForAdmin, getCourseForAdmin |
| The learner action is persona, then slug check, then one data call, then redirect to the done page | app/learn/actions.ts → completeCourseAction |
| The last step of a course is a "Complete course" button, marked as the place that changes for exams | components/app/finish-step.tsx → FinishStep |
| The reader shows the finish step on the last page; the sidebar isn't clickable, so learners move with Next and Previous | components/app/course-reader.tsx → CourseReader, FinishStep |
| The done page needs a completion and shows only its date | app/learn/courses/[slug]/done/page.tsx → completedAt |
| The status switch shows a server refusal as an error toast | components/admin/status-switch.tsx → StatusSwitch |
| The course edit page says the last page ends with a Complete button | app/admin/courses/[id]/page.tsx → EditCoursePage, Complete button |
| The demo data keeps the three Live courses without an exam on purpose | db/seed/seed.mjs → the three Live courses have NO exam |
| The data-test helper sets a course Live and expects success | lib/data/learning.test.ts → liveCourse |
| Browser tests click "Complete course" | e2e/lms.spec.ts → Complete course |
| The admin form pattern to copy | components/admin/page-form.tsx → PageForm |

### More risks
| Risk | What we do |
|---|---|
| An admin removes the exam from a Live course, leaving it broken for learners | Removing the exam locks the course and re-runs the go-live rule in the same transaction; on a Live course it's refused with the rule's reason (R2, R6). A data test proves it. Saving a replacement exam is always a valid exam (AC-2, AC-3), so it can't break a Live course. |
| An admin changes the exam while a learner is submitting, so the answers are scored against the wrong questions | Both the exam save and the submit lock the course row first (R2), so they run one after the other. A submit whose answer ids no longer belong to the exam is refused, not scored. A data test saves a new exam, then submits the old answer ids. |
| Existing data tests and browser tests set courses Live with only pages, and the new rule refuses them | The `liveCourse` helper and the "creates a course…" and "reorders pages…" browser tests add an exam before setting Live. This adds a step to their setup; what each test asserts doesn't change (T3). |
| The percentage is off by one at the edges | Scoring is a pure function with unit tests for 0 of 1, 1 of 3, 2 of 3 and 5 of 5 (R3). |
| A learner submits for a Draft course by calling the action directly | The submit reads the course with the Live filter in SQL and refuses anything else (R7), as completing does today. A data test proves it. |

### Decisions in detail
- **Migration `002_exams.sql`** (R12, R9), plus meanings in `steering/schema.md`:
  - `exam_questions (id, course_id references courses on delete cascade, position int check (position > 0), text text check (length between 1 and 500), unique (course_id, position))`.
  - `exam_options (id, question_id references exam_questions on delete cascade, position int check (position between 1 and 4), text text check (length between 1 and 500), is_correct boolean not null, unique (question_id, position))`, plus a partial unique index on `(question_id) where is_correct` so the database allows at most one correct answer per question. "Exactly four" and "exactly one" are checked by the domain rule inside the save transaction, because a row-level constraint can't count siblings.
  - `course_completions` gains `correct_count int` and `question_count int`, both nullable (null = completed before exams, Q2), with `check ((correct_count is null) = (question_count is null))`, `check (question_count between 1 and 5)` and `check (correct_count between 0 and question_count)`.
  - "A course has an exam" means it has at least one row in `exam_questions`. No separate exams table.
- **Domain, `lib/domain/exam.ts`** with `exam.test.ts` (R3): `validateExam(input): RuleResult` (AC-2, AC-3, blank and duplicate answers, 500-character limit) · `scoreExam(questions, answers): { ok, correct, total } | { ok: false, reason }` (refuses a missing answer, a second answer to one question, or an answer that isn't one of that question's options; Q6) · `scorePercent(correct, total): number` (Q5, nearest whole number).
- **`canGoLive`** in `lib/domain/course.ts` becomes `canGoLive({ pageCount, questionCount })`. It checks pages first, then the exam, so a course with no pages still gets today's "Add at least one page…" message and the existing assertion on that message holds. Its unit test file gets new cases. The signature change updates the existing call in `setCourseStatus` and the existing tests' arguments, not what they assert.
- **Admin data, `lib/data/courses.ts`:** `saveExam(courseId, input)`: one `sql.begin`; `select … from courses where id = $1 for update`; `validateExam`; delete the course's questions (options cascade); insert the new ones (R2, R5). `deleteExam(courseId)`: one `sql.begin`; lock the course; if Live, refuse with `canGoLive`'s reason; else delete (R6). `getExamForAdmin(courseId)`. `setCourseStatus` adds the question count to its locked read. `getCourseForAdmin` adds `questionCount` for the Exam section.
- **Learner data, `lib/data/learning.ts`:** `getLiveCourse` also returns `exam: { id, text, options: { id, text }[] }[]` (never `is_correct`) and the learner's `correctCount` / `questionCount`. `submitExam(slug, learnerId, answers: { questionId, optionId }[])`: one `sql.begin`; lock the Live course `for update` (R7); if the learner already has a completion, return its stored score (checked first, so a resubmit after an exam change still gets the first score); load the questions and correct options; `scoreExam`; `insert into course_completions … on conflict (course_id, learner_id) do nothing` (R9); return the stored score either way, so a second submit shows the first result. `completeCourse` refuses when the locked course has any questions (R5), returning a reason the action shows as an error ("This course now ends with an exam…"); it stays for courses without an exam (Q1 A). Its return type changes from `boolean` to a result with a reason; `completeCourseAction` and `FinishStep` show the reason inline.
- **Actions:** `app/admin/actions.ts` → `saveExamAction`, `deleteExamAction`, copying `setStatusAction` (R4). The zod schema for the exam input goes in `lib/validation.ts`, because a `"use server"` file may only export async functions. `app/learn/actions.ts` → `submitExamAction(slug, answers)`, copying `completeCourseAction`; it redirects to the done page.
- **Learner UI:** `CourseReader` gets `exam` in its props, built in `app/learn/courses/[slug]/page.tsx` from only ids and text (R8). When the course has an exam, Next on the last page opens an exam step (new `components/app/exam-step.tsx`), and the page counter reads "Exam" on that step. The step uses radio groups with a Submit button that's enabled once every question has an answer; the server re-checks (R5). `FinishStep` stays for courses without an exam and for a learner who has already completed. The done page shows "Your score: N%" when the score isn't null.
- **Admin UI:** an "Exam" card on `EditCoursePage` showing the question count and an "Edit exam" link to a new route `app/admin/courses/[id]/exam` (with its own `loading.tsx`) that renders `ExamForm`, copying `PageForm`. "Remove exam" confirms with `AlertDialog`, copying `page-list.tsx`.
- **Tests:** unit tests for `validateExam`, `scoreExam`, `scorePercent` and the new `canGoLive` cases. Data tests in a new `lib/data/exam.test.ts` with its own people and courses (T4): AC-1 to AC-4, AC-6, AC-8, plus the refusals in the risks above. The `liveCourse` helper adds a one-question exam before setting Live. Browser test: a new spec that writes an exam through the UI, sets the course Live, takes it as a learner and sees the score (T6). The existing "creates a course…" and "reorders pages…" tests add an exam through the UI before setting Live.
- **Steering vs code:** no disagreement found. If Q1 is A, `steering/coding-rules.md` R6 needs a note that Live courses from before the exam feature are exempt from the exam check until an admin writes one. The steering owner (@eng-leads) adds it.
- **Alternatives considered:** a separate `exam_results` table with its own unique constraint. Rejected: completion and score happen together and once, so one row with one constraint can't disagree with itself. Storing each answer: not needed for Q4 A. It would be needed for Q4 B or Q7 B.

### Rejected reader findings
- none
