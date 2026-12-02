| Task | AC | Test | Failed first (why) | Passed |
|---|---|---|---|---|
| T2 | AC-2 | AC-2 · refuses an exam with no questions | stub `validateExam` returned `{ ok: true }` for `[]` | 2026-12-02 |
| T2 | AC-2 | AC-2 · accepts one to five questions | passed on the stub (an "accepts" case; the refusals beside it went red) | 2026-12-02 |
| T2 | AC-2 | AC-2 · refuses more than five questions | stub returned `{ ok: true }` for 6 questions | 2026-12-02 |
| T2 | AC-3 | AC-3 · refuses a question without exactly four options | stub returned `{ ok: true }` for 3 and 5 options | 2026-12-02 |
| T2 | AC-3 | AC-3 · refuses a correct-option number outside the four | stub returned `{ ok: true }` for -1, 4 and 1.5 | 2026-12-02 |
| T2 | AC-3 | AC-3 · refuses an empty option | stub returned `{ ok: true }` for a blank option | 2026-12-02 |
| T2 | — | refuses an empty question | stub returned `{ ok: true }` for a blank question | 2026-12-02 |
| T2 | — | refuses a question over 300 characters and allows exactly 300 | stub returned `{ ok: true }` for 301 characters | 2026-12-02 |
| T2 | — | refuses an option over 200 characters and allows exactly 200 | stub returned `{ ok: true }` for 201 characters | 2026-12-02 |
| T2 | — | allows two identical options | passed on the stub (an "accepts" case) | 2026-12-02 |
| T3 | AC-7 | AC-7 · counts the answers that equal each question's correct option | stub `scoreExam` returned `{ correct: 0, total: 0 }` | 2026-12-02 |
| T3 | AC-7 | AC-7 · shows right out of asked as a whole percent, halves rounding up | stub `scorePercent` returned 0 for 1 of 3 | 2026-12-02 |
| T3 | — | rounds an exact half up, not down | stub returned 0 for 1 of 8 | 2026-12-02 |
| T4 | AC-1 | AC-1 · saves an exam and reads it back | stub `getExamForAdmin` returned `[]` after a save | 2026-12-02 |
| T4 | AC-1 | AC-1 · replaces the previous questions when saved again | stub stored nothing; read back `[]` | 2026-12-02 |
| T4 | AC-2 | AC-2 · refuses an exam of six questions and stores nothing | stub `saveExam` returned `{ ok: true }` | 2026-12-02 |
| T4 | AC-3 | AC-3 · refuses a correct-option number outside the four and stores nothing | stub returned `{ ok: true }` | 2026-12-02 |
| T4 | AC-2 | AC-2 · refuses an empty or invalid save on a Live course and keeps its exam (R6) | stub returned `{ ok: true }` for an empty save | 2026-12-02 |
| T4 | — | saves an exam on a Live course that had none (R6 recorded exception) | stub stored nothing; count was 0, expected 1 | 2026-12-02 |
| T4 | — | refuses a course that doesn't exist | stub returned `{ ok: true }` | 2026-12-02 |
| T5 | AC-1 | AC-1 · writes a course's exam on its own screen | the admin course page had no Exam section (`exam-section` not found) | 2026-12-02 |
| T6 | AC-4 | AC-4 · needs an exam, checked after the pages | `canGoLive(1, 0)` returned `{ ok: true }` (rule ignored the exam) | 2026-12-02 |
| T6 | AC-4 | AC-4 · refuses Live without an exam | `setCourseStatus` set an exam-less course Live (`{ ok: true }`) | 2026-12-02 |
| T6 | AC-4 | AC-4 · a Live course without an exam, set to Draft, is refused when set Live again | second Live returned `{ ok: true }` | 2026-12-02 |
| T6 | AC-4 | AC-4 · sets a course with an exam Live | passed before the change (the allowed case; the refusals beside it went red) | 2026-12-02 |
| T7 | AC-5 | AC-5 · reads a Live course's exam in order, without the correct answers | stub `getLiveCourse` returned `exam: []` | 2026-12-02 |
| T7 | AC-5 | AC-5 · reads an empty exam for a Live course without one | passed on the stub (the neutral case; the read beside it went red) | 2026-12-02 |
| T7 | AC-7 | AC-7 · reads the learner's questions right and asked from their completion | stub returned `[null, null]`, expected `[2, 3]` | 2026-12-02 |
| T8 | AC-6 | AC-6 · submitting records the completion | stub `submitExam` recorded nothing (0 rows) | 2026-12-02 |
| T8 | AC-7 | AC-7 · scores the chosen answers against the stored correct options | stub recorded nothing; expected 2 of 3 | 2026-12-02 |
| T8 | AC-8 | AC-8 · a second submit with different answers keeps the first score | stub recorded nothing; expected the first 2 of 3 | 2026-12-02 |
| T8 | AC-6 | AC-6 · refuses question ids that aren't the course's current ones, and records nothing | stub returned `{ ok: true }` | 2026-12-02 |
| T8 | AC-6 | AC-6 · refuses a submit that misses a question, and records nothing | stub returned `{ ok: true }` | 2026-12-02 |
| T8 | — | refuses an answer outside the four options, and records nothing | stub returned `{ ok: true }` | 2026-12-02 |
| T8 | — | refuses a course that isn't Live, and records nothing (R5, R7) | stub returned `{ ok: true }` | 2026-12-02 |
| T8 | — | refuses a Live course that has no exam, and records nothing | stub returned `{ ok: true }` | 2026-12-02 |
| T9 | AC-5 | AC-5 · the exam is the final screen, and submitting it completes the course (AC-6) | the exam course still showed the "Complete course" button on its last page (expected none) | 2026-12-02 |
| T10 | AC-6 | AC-6 · refuses Complete on a course that has an exam, and records nothing | `completeCourse` returned `true` and recorded the completion | 2026-12-02 |
| T10 | AC-6 | AC-6 · still records Complete on a Live course without an exam | passed before the change (the allowed case; the refusal beside it went red) | 2026-12-02 |
| T11 | AC-7 | AC-7 · sees the score as a whole percent, and again on coming back, with no retake (AC-8) | the done page showed no score (`exam-score` not found) | 2026-12-02 |
