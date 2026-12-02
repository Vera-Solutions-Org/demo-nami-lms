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
