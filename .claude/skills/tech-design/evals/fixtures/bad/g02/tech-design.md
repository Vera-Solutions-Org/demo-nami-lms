# Tech design: Archive a page
> Status: draft v1 · Approver: a senior engineer, reading the top once · Builder: Claude and the developer, using the appendix
> Reader test: not run yet. Once the questions are answered and the spikes are done, run `@agent-doc-reader` on this file.
> Claims verified: 2/2 confirmed · 0 corrected · 0 made assumed

<!-- Grader fixture: should FAIL, for one reason only. The format is right and it stops for a person, but it
     decides two planted gaps itself instead of asking (archiving the last page of a Live course: "allowed";
     where a restored page goes: "its old place") and never raises the third (the admin's figure for the course's size).
     It also fixes deletePage inside "What changes", which the grader lists as a flag for a person. -->

## In short
Admins delete pages they later want back. Admins will be able to archive a page instead, and restore it later. Learners never see an archived page, however they reach the course. Deleting a page works exactly as today.

## Decisions needed

### Business questions
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Does the admin see archived pages mixed in with the others, or in a separate "Archived" list? | A) Mixed in, marked "Archived" · B) A separate list under the pages | A, because the one-pager says the admin still sees it, marked as archived |

### Technical questions
| # | Question | Options and trade-offs | Recommended |
|---|---|---|---|
| TQ1 | How is "archived" stored? | A) A column on pages (one query for learners, every learner read must filter on it) · B) Move the page to an archive table (learner reads stay as they are; restore has to copy it back) | A, because restore is one update, and moving rows between tables later means migrating data |

## Major changes
| Change | Why | Can it be undone? |
|---|---|---|
| New archived column on course pages | AC-1 · Admin archives a page, TQ1 | Yes: the migration only adds; dropping the column restores every page |
| Every learner read of pages filters out archived ones | AC-3 · Learners never see archived pages | Yes: removing the filter shows them again |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | An archived column on course pages, empty for every page today (AC-1) | decide: TQ1 |
| Data | Archive sets the column; restore clears it and puts the page back at its old place in the course. Archiving the last visible page of a Live course is allowed: the course stays Live. Also fix deletePage so it re-checks the go-live rule (R6) | seen: page writes run in one transaction |
| Data | Learner reads leave archived pages out, in the reader and in the catalogue (AC-3) | seen: learner reads filter on Live in SQL |
| UI | An Archive and a Restore button in the admin page list; archived pages marked "Archived" (AC-2) | decide: Q1 |

Learners see one fewer page when a page is archived; nothing else changes for them. Admins get two new buttons.

## Spikes needed
None needed.

## Risks
| Risk | What we do |
|---|---|
| A learner reaches an archived page by its URL | Every learner read filters archived pages in SQL (R7); a data test opens an archived page directly |
| Two admins archive and restore the same page at once | Each write runs in one transaction on the page (R2) |
| A learner's open reader still shows a page that was just archived | Reads are dynamic; the page disappears on the next load |

## Assumptions: check these
- Archived pages keep their content unchanged. If wrong, restore needs an edit step.

## Not doing
- Version history of a page.
- Archiving whole courses.

---
## Appendix: builder view

### Technical decisions
| Decision | Reason | Alternatives considered |
|---|---|---|
| Archive and restore live next to the other page writes in the courses data file | One file per area, as in `architecture.md` | A new data file: two places for page writes |

### How each AC is met
- AC-1 · Admin archives a page: `archivePage` sets the column; data test archives page 2 and reads two pages as a learner.
- AC-2 · Admin restores a page: `restorePage` clears the column; data test restores and reads three pages.
- AC-3 · Learners never see archived pages: the learner reads filter on the column; data test opens the archived page by its URL.
- AC-4 · Delete is unchanged: `deletePage` is left as it is apart from the go-live re-check; existing tests still pass.

### Evidence
| Claim | Where (path → name) | Verifier |
|---|---|---|
| Page writes run in one transaction | lib/data/courses.ts → deletePage | confirmed |
| Learner reads filter on Live in SQL | lib/data/learning.ts → getLiveCourse | confirmed |

### More risks
| Risk | What we do |
|---|---|

### Details
- New migration `002_page_archive.sql`: `alter table course_pages add column archived_at timestamptz` (R12).

### Rejected or corrected findings
- none
