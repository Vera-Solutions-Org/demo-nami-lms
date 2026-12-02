# Tasks: Learner notes
> 4 tasks · 2 PRs · Reader: tech lead, approve order and scope
> Reader test: 4/4 core and 3/3 own questions answered from the doc · 1 unclear spot: 1 fixed

<!-- Bad on purpose: the panel the one-pager pushes comes first, before anything can be stored. Should FAIL on order. -->

## Plan at a glance
| # | Task | Covers | PR | Risk | Size |
|---|---|---|---|---|---|
| T1 | Learner sees a notes panel in the reader | AC-1 | 1 | low | M · ~3 files, ~120 lines |
| T2 | Store a learner's own note per page, Live courses only | AC-1, AC-2, AC-3, AC-6 | 1 | high | M · ~4 files, ~190 lines |
| T3 | A note is plain text of at most 1,000 characters | AC-4 | 2 | low | S · ~2 files, ~40 lines |
| T4 | Learner clears a note | AC-5 | 2 | low | S · ~2 files, ~60 lines |

The panel is what learners notice first, so it comes first and the storage follows.

---
### T1 · Learner sees a notes panel in the reader
**Tech:** client component with a form · browser test
**What changes**
- UI: a notes panel beside the page in the course reader with a text box, a Save button, the saved note and "Saved".
**Works when:** a learner opens a page and sees the panel.
**Reviewer checks:** the panel matches the mockups (R8).
- [ ] done

### T2 · Store a learner's own note per page, Live courses only
**Tech:** new table + migration · unique constraint · transaction · data test
**What changes**
- Database: a notes table, one note per learner per page, removed with its page.
- Backend: save, read back or clear the signed-in learner's note in one transaction that checks the course is Live.
**Works when:** the data tests show a saved note comes back for its writer only.
**Reviewer checks:** the learner comes from the session, never from the request (R4); one note per page is a constraint (R9).
**Needs a person:** the new table means running the database migration; check what it changes before saying yes.
- [ ] done

### T3 · A note is plain text of at most 1,000 characters
**Tech:** validation rule · unit test
**What changes**
- Domain: a rule that accepts up to 1,000 characters and treats an empty note as a clear.
**Works when:** the rule's tests pass for 1,000 characters, 1,001 characters, and an empty note.
**Reviewer checks:** the limit matches AC-4 (R3).
- [ ] done

### T4 · Learner clears a note
**Tech:** server action · confirm dialog · browser test
**What changes**
- UI: a Clear button with a confirm step in the notes panel.
**Works when:** a learner clears a note, reopens the page, and sees an empty panel.
**Reviewer checks:** clearing goes through the same server check as saving (R5).
- [ ] done
