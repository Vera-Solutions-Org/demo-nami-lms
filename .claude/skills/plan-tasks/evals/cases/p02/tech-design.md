# Tech design: Learner notes
> Status: approved v2 · Approver: a senior engineer, reading the top once · Builder: Claude and the developer, using the appendix
> Reader test: 5/5 core and 5/6 own questions answered from the doc · 3 blocking spots: 2 fixed, 1 moved to Decisions, 0 rejected · 2 minor: 2 fixed
> Claims verified: 3/3 confirmed · 0 corrected · 0 made assumed

## In short
Learners lose the notes they write while reading. Each learner can keep one private plain-text note per course page, shown in a panel beside the page. The note is saved on the server, so it's still there next time. Admins never see notes.

## Decisions needed

### Business questions
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | What happens to notes when a page is deleted? | A) Deleted with the page · B) Kept, hidden | A, because a note without its page makes no sense |
| Q2 | Does the panel save as you type, or on Save? | A) On Save · B) As you type | A, because the one-pager describes a Save button, and it's one write per save |

### Technical questions
None: the storage shape follows the existing one-row-per-learner pattern, and keeping notes only in the browser is ruled out by the one-pager (notes survive on any device).

## Major changes
| Change | Why | Can it be undone? |
|---|---|---|
| New table for notes, one per learner per page, deleted with the page | AC-1 · Learner saves a note on a page, Q1 | Yes: the migration only adds; dropping the table removes the feature's data |
| The course reader gets a notes panel beside the page | AC-1 · Learner saves a note on a page | Yes: removing the panel leaves the reader as it is today |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | A notes table: one note per learner per page, plain text (AC-1, AC-2) | seen: completions are one row per learner per course |
| Domain | A rule: a note is at most 1,000 characters; empty means clear (AC-4, AC-5) | assumed |
| Data | Save or clear a note in one transaction that checks the course is Live; read a learner's own note for a page (AC-3, AC-6) | seen: the completion write checks Live the same way |
| Actions | The learner's save and clear actions validate input; the learner comes from the session, never from the request | assumed |
| UI | A notes panel beside the page in the course reader: text box, Save, Clear with a confirm | decide: Q2 |

The panel is the visible part, but it only works once notes are stored and read back. Notes belong to the learner in the session, so no other learner can reach them.

## Spikes needed
None needed.

## Risks
| Risk | What we do |
|---|---|
| One learner reads another's note by sending a different id | The learner id comes from the session only; the read filters on it (R4, R8); a data test reads as another learner |
| A note is saved on a Draft course | The save re-checks Live inside its transaction (R5, R7); a data test saves on a Draft course |
| Two quick saves create two notes for one page | A unique constraint on learner + page; the save updates the existing note (R9) |
+1 more risk in the appendix

All three are "the server must decide", so each has its own test.

## Assumptions: check these
- One note per page is enough. If wrong, the table and the panel change.
- Plain text is enough. If wrong, notes need the rich-text sanitiser (R10).

## Not doing
- Admins reading notes.
- Formatting or exporting notes.
- Considered, not acting: a list of all my notes across courses. Not asked for.

## Changed since v1
- Q1 answered: deleted with the page (A). Q2: on Save (A).

---
## Appendix: builder view

### Technical decisions
| Decision | Reason | Alternatives considered |
|---|---|---|
| `saveNote` copies the completion write: lock, check Live, write | It's the agreed pattern for a guarded write (R2, R5) | A check in the action only: rejected, the action isn't the last line of defence (R5) |
| One upsert for save, so a second save updates the note | Two quick saves can't create two notes (R9) | Read then insert or update: two statements, a race between them |
| The page passes the reader only the learner's own note | The client component never receives another learner's data (R8) | Fetching the note from the browser: one more route to protect |

### How each AC is met
- AC-1 · Learner saves a note on a page: `saveNote` upserts the row; data test saves and reads back.
- AC-2 · The note comes back: `getNote` on page load; browser test saves, leaves the course, returns and sees the note.
- AC-3 · Notes are private: every read filters on the session learner; data test reads as another learner and gets nothing.
- AC-4 · A note is at most 1,000 characters: `validNote` in the domain; unit tests for 1,000 and 1,001 characters.
- AC-5 · Learner clears a note: an empty note deletes the row; data test.
- AC-6 · Notes only on Live courses: `saveNote` checks Live inside its transaction; data test saves on a Draft course and is refused.

### Evidence
| Claim | Where (path → name) | Verifier |
|---|---|---|
| Completions are one row per learner per course, enforced by a unique constraint | db/migrations/001_core.sql → course_completions | confirmed |
| The completion write checks the course is Live inside one transaction | lib/data/learning.ts → completeCourse | confirmed |
| The reader is a client component fed by props built on the server | components/app/course-reader.tsx → CourseReader | confirmed |

### More risks
| Risk | What we do |
|---|---|
| A page is deleted while a learner is typing a note | The save finds no page and returns a reason; the panel shows "This page was removed" |

### Details
- New migration `002_page_notes.sql`: `page_notes (learner_id, page_id references course_pages on delete cascade, body text, updated_at, unique (learner_id, page_id))` (R9, R12).
- `validNote` in a new `lib/domain/note.ts` with unit tests (R3).
- `saveNote`, `clearNote`, `getNote` in `lib/data/learning.ts`: one `sql.begin`; join the page to its course `for update` and check Live; upsert with `on conflict (learner_id, page_id) do update` (R2, R5, R9).
- The page builds the reader's props with only the learner's own note (R8).

### Rejected or corrected findings
- none
