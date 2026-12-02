| Task | AC | Test | Failed first (why) | Passed |
|---|---|---|---|---|
| T1 | AC-2 | AC-2 · accepts one question and five questions | Passed against the stub that accepts everything (the accepting side); the refusal tests below are the ones that failed first | 2026-12-02 |
| T1 | AC-2 | AC-2 · refuses an exam with no questions | `validateExam` stub returned `{ ok: true }`, expected the "at least one question" refusal | 2026-12-02 |
| T1 | AC-2 | AC-2 · refuses an exam with six questions | stub returned `{ ok: true }`, expected the "at most 5 questions" refusal | 2026-12-02 |
| T1 | AC-3 | AC-3 · refuses a question with three or five answers | stub returned `{ ok: true }`, expected "needs exactly 4 answers" | 2026-12-02 |
| T1 | AC-3 | AC-3 · refuses a question with no correct answer or two correct answers | stub returned `{ ok: true }`, expected "needs exactly one correct answer" | 2026-12-02 |
| T1 | — | refuses a blank question or a blank answer | stub returned `{ ok: true }`, expected "needs text" | 2026-12-02 |
| T1 | — | accepts 500 characters and refuses 501, for a question or an answer | stub returned `{ ok: true }` for 501 characters, expected "over 500 characters" | 2026-12-02 |
| T1 | — | refuses two answers to one question with the same text, ignoring case and outer spaces | stub returned `{ ok: true }` for "Yes" / " yes ", expected "two answers with the same text" | 2026-12-02 |
| T2 | AC-1 | AC-1 · a saved two-question exam reads back in order, with the right answers marked and a question count of 2 | `saveExam` stub stored nothing; `getExamForAdmin` returned `[]`, expected the two questions | 2026-12-02 |
| T2 | AC-1 | AC-1 · saving again replaces the course's exam | stub stored nothing; read back `[]`, expected `["New question?"]` | 2026-12-02 |
| T2 | AC-2 | AC-2 · refuses an exam with no questions or six questions, and stores nothing | `saveExam` stub returned `{ ok: true }` for no questions, expected the "at least one question" refusal | 2026-12-02 |
| T2 | AC-3 | AC-3 · refuses a question with three answers or two correct answers, and stores nothing | `saveExam` stub returned `{ ok: true }` for three answers, expected "needs exactly 4 answers" | 2026-12-02 |
| T3 | AC-5 | AC-5 · refuses the old Complete button on a Live course with an exam, and records nothing | `completeCourse` returned `true` (and recorded a completion) for a Live course with an exam, expected the "now ends with an exam" refusal | 2026-12-02 |
| T5 | AC-4 | AC-4 · refuses a course with pages but no exam, with the exam reason | `canGoLive` took only a page count and returned `{ ok: true }`, expected "Add an exam before setting the course Live." | 2026-12-02 |
| T5 | AC-4 | AC-4 · checks pages first, so a course with no pages and no exam gets the pages reason | returned `{ ok: true }` (old signature read the object as a page count), expected the pages reason | 2026-12-02 |
| T5 | AC-4 | AC-4 · refuses to set a course with pages but no exam Live, and it stays Draft | `setCourseStatus` returned `{ ok: true }` for a course with a page and no exam, expected the exam refusal | 2026-12-02 |
| T4 | AC-1 | AC-1 · writes a two-question exam from the course's edit page and reads it back | the course's edit page had no Exam section: `getByTestId('exam-summary')` not found, expected "No exam yet" | 2026-12-02 |
| T6 | AC-4 | AC-4 · removes the exam from a Draft course | `deleteExam` stub returned `{ ok: true }` and removed nothing: 1 question still stored, expected 0 | 2026-12-02 |
| T6 | AC-4 | AC-4 · refuses to remove a Live course's exam with the exam reason, and its questions stay | `deleteExam` stub returned `{ ok: true }` on a Live course, expected "Add an exam before setting the course Live." | 2026-12-02 |
| T7 | AC-7 | AC-7 · counts right answers out of the number of questions | `scoreExam` stub returned `{ ok: true, correct: 0, total: 0 }`, expected 2 of 3 | 2026-12-02 |
| T7 | AC-7 | AC-7 · scores 0 of 1 as 0%, 1 of 3 as 33%, 2 of 3 as 67% and 5 of 5 as 100% | `scorePercent` stub returned 0 for 1 of 3, expected 33 | 2026-12-02 |
| T7 | AC-6 | AC-6 · refuses answers that leave a question unanswered | `scoreExam` stub returned `{ ok: true }`, expected "Answer every question before submitting." | 2026-12-02 |
| T7 | AC-6 | AC-6 · refuses two answers to one question | `scoreExam` stub returned `{ ok: true }`, expected "Pick one answer per question." | 2026-12-02 |
| T8 | AC-5 | AC-5 · a learner's read of a Live course carries its exam in order, with no correct answers and no score yet | `getLiveCourse` stub returned `exam: []`, expected the two questions' text in order | 2026-12-02 |
| T8 | AC-5 | AC-5 · a Draft course with an exam is still not found for a learner | Passed first: a guard on today's Live filter (R7), kept so the exam read can't loosen it; the test above is the one that failed first | 2026-12-02 |
| T7 | — | refuses an answer that isn't one of that question's own answers | `scoreExam` stub returned `{ ok: true }`, expected the "exam has changed" refusal | 2026-12-02 |
| T9 | AC-6 | AC-6 · submitting 2 right out of 3 records a completion with that score | `submitExam` stub returned `{ ok: true, correctCount: null, questionCount: null }` and stored nothing, expected 2 of 3 | 2026-12-02 |
| T9 | AC-7 | AC-7 · the learner's read of the course returns the score after submitting | stub recorded nothing: `completedAt` was null, expected a Date and 2 of 3 | 2026-12-02 |
| T9 | AC-8 | AC-8 · a second submit with different answers returns the first score, and there's still one completion | stub returned `correctCount: null`, expected the first submit's 0 of 3 | 2026-12-02 |
| T9 | AC-6 | AC-6 · refuses answers that leave a question unanswered, and records nothing | stub returned `{ ok: true }`, expected "Answer every question before submitting." | 2026-12-02 |
| T9 | — | refuses answers sent after the admin re-saved the exam, and records nothing | stub returned `{ ok: true }`, expected the "exam has changed" refusal | 2026-12-02 |
| T9 | — | refuses a Draft course as not found, and records nothing | stub returned `{ ok: true }`, expected `null` | 2026-12-02 |
| T9 | AC-8 | AC-8 · a learner who completed before the course had an exam gets no score, and nothing is stored | Passed first: the stub's answer (no score, nothing stored) is this case's expected outcome (Q2 A); kept as a guard on the check order. The tests above failed first | 2026-12-02 |
| T10 | AC-5 | AC-5 · takes the exam after the last page and sees their score | the last page of a course with an exam still showed "Complete course" (`toHaveCount(0)` found 1), expected Next to lead to the exam | 2026-12-02 |
| T11 | AC-8 | AC-5 · takes the exam after the last page and sees their score | the T10 test, extended: back on the course after submitting, "You completed this course on" was not visible (the last page still offered Next into the exam) | 2026-12-02 |
| T12 | AC-5, AC-7 | screens (phone) | Before the change the run passed but saved no `phone-05-done.png` (the T5 skip left out the end of the course); the phone run never reached "Course complete" | 2026-12-02 |
| T13 | AC-7 | AC-7 · refuses an exam with no questions, so a percentage is never worked out of zero | `scoreExam([], [])` returned `{ ok: true, correct: 0, total: 0 }`, expected the "This exam has changed…" refusal | 2026-12-02 |
