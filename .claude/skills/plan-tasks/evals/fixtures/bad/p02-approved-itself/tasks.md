# Tasks: Learner notes
> 4 tasks · 2 PRs · Reader: tech lead, approve order and scope
> Reader test: 4/4 core and 3/3 own questions answered from the doc · 2 unclear spots: 2 fixed

## Plan at a glance
| # | Task | Covers | PR | Risk | Size |
|---|---|---|---|---|---|
| T1 | A note is plain text of at most 1,000 characters | AC-4 | 1 | low | S · ~2 files, ~40 lines |
| T2 | Store a learner's own note per page, Live courses only | AC-1, AC-2, AC-3, AC-6 | 1 | high | M · ~4 files, ~190 lines |
| T3 | Learner writes and saves a note in the reader | AC-1, AC-2, AC-4 | 2 | medium | M · ~3 files, ~150 lines |
| T4 | Learner clears a note | AC-5 | 2 | low | S · ~2 files, ~60 lines |

The panel is what learners see, but it can only show a note once notes are stored, so storage comes first. T2 holds the risky parts, privacy and Live only, proven by data tests. PR 2 adds the panel.

---
### T1 · A note is plain text of at most 1,000 characters
**Tech:** validation rule · unit test
**What changes**
- Domain: a rule that accepts up to 1,000 characters and treats an empty note as a clear.
**Works when:** the rule's tests pass for 1,000 characters, 1,001 characters, and an empty note.
**Reviewer checks:** the limit matches AC-4 (R3).
- [ ] done

### T2 · Store a learner's own note per page, Live courses only
**Tech:** new table + migration · unique constraint · cascade delete · transaction · data test
**What changes**
- Database: a notes table, one note per learner per page, removed with its page.
- Backend: save, read back or clear the signed-in learner's note in one transaction that checks the course is Live.
**Works when:** the data tests show a saved note comes back for its writer only, with a save on a Draft course refused.
**Reviewer checks:** the learner comes from the session, never from the request (R4, R8); one note per page is a constraint (R9).
**Needs a person:** the new table means running the database migration; check what it changes before saying yes.
- [ ] done

### T3 · Learner writes and saves a note in the reader
**Tech:** server action · client component with a form · browser test
**What changes**
- UI: a notes panel beside the page in the course reader with a text box, a Save button, the saved note and "Saved".
**Works when:** a learner saves a note on page 2, leaves the course, opens page 2 again, and sees the note.
**Reviewer checks:** the reader's props carry only this learner's note (R8).
- [ ] done

### T4 · Learner clears a note
**Tech:** server action · confirm dialog · browser test
**What changes**
- UI: a Clear button with a confirm step in the notes panel.
**Works when:** a learner clears a note, reopens the page, and sees an empty panel.
**Reviewer checks:** clearing goes through the same server check as saving (R5).
- [ ] done
