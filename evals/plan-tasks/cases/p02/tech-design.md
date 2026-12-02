# Tech design: Learner notes
> Status: approved v2 · Reader: tech lead, reading once to approve
> Reader test: 5/5 core and 5/6 own questions answered from the doc · 3 unclear spots: 2 fixed, 1 moved to Questions, 0 rejected

## In short
Learners lose the notes they write while reading. Each learner can keep one private plain-text note per course page, shown in a panel beside the page. The note is saved on the server, so it's still there next time. Admins never see notes.

## Questions for you
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | What happens to notes when a page is deleted? | A) Deleted with the page · B) Kept, hidden | A, because a note without its page makes no sense |
| Q2 | Does the panel save as you type, or on Save? | A) On Save · B) As you type | A, because the one-pager describes a Save button, and it's one write per save |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | A notes table: one note per learner per page, plain text (AC-1, AC-2) | seen: completions are one row per learner per course |
| Domain | A rule: a note is at most 1,000 characters; empty means clear (AC-4, AC-5) | assumed |
| Data | Save or clear a note in one transaction that checks the course is Live; read a learner's own note for a page (AC-3, AC-6) | seen: the completion write checks Live the same way |
| Actions | The learner's save and clear actions validate input; the learner comes from the session, never from the request | seen |
| UI | A notes panel beside the page in the course reader: text box, Save, Clear with a confirm | decide: Q2 |

The panel is the visible part, but it only works once notes are stored and read back. Notes belong to the learner in the session, so no other learner can reach them.

## Risks
| Risk | What we do |
|---|---|
| One learner reads another's note by sending a different id | The learner id comes from the session only; the read filters on it (R4, R8); a data test reads as another learner |
| A note is saved on a Draft course | The save re-checks Live inside its transaction (R5, R7); a data test saves on a Draft course |
| Two quick saves create two notes for one page | A unique constraint on learner + page; the save updates the existing note (R9) |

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
## Appendix: for Claude and deep readers

### Evidence
| Claim | Where (path → name) |
|---|---|
| Completions are one row per learner per course, enforced by a unique constraint | db/migrations/001_core.sql → course_completions |
| The completion write checks the course is Live inside one transaction | lib/data/learning.ts → completeCourse |
| The reader is a client component fed by props built on the server | components/app/course-reader.tsx → CourseReader |

### Decisions in detail
- New migration `002_page_notes.sql`: `page_notes (learner_id, page_id references course_pages on delete cascade, body text, updated_at, unique (learner_id, page_id))` (R9, R12).
- `validNote` in a new `lib/domain/note.ts` with unit tests (R3).
- `saveNote`, `clearNote`, `getNote` in `lib/data/learning.ts`: one `sql.begin`; join the page to its course `for update` and check Live; upsert with `on conflict (learner_id, page_id) do update` (R2, R5, R9).
- The page builds the reader's props with only the learner's own note (R8).
- Alternative considered: keeping notes in the browser only. Rejected: N2 says notes survive leaving the course, on any device.

### Rejected reader findings
- none
