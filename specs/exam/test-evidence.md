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
