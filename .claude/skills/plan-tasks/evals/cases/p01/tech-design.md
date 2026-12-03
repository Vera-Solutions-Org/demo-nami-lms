# Tech design: Course tags
> Status: approved v2 · Approver: a senior engineer, reading the top once · Builder: Claude and the developer, using the appendix
> Reader test: 5/5 core and 4/5 own questions answered from the doc · 2 blocking spots: 2 fixed, 0 moved to Decisions, 0 rejected · 1 minor: 1 fixed
> Claims verified: 3/3 confirmed · 0 corrected · 0 made assumed

## In short
Learners can't find courses on one topic. Admins give each course up to three tags from a fixed list of four, and learners filter the course list by one tag. Courses without tags still show under "All topics". Nothing else changes for learners.

## Decisions needed

### Business questions
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Does the filter remember the learner's choice? | A) No, "All topics" each visit · B) Yes, in the address bar | B, because a learner can share or reload a filtered list |

### Technical questions
| # | Question | Options and trade-offs | Recommended |
|---|---|---|---|
| TQ1 | Where does the list of four tags live? | A) In the code, as a fixed list (no admin screen; a new tag needs a release) · B) In a database table (admins could add tags later; one more table and screen nobody asked for) | A, because the one-pager says the list is fixed and admins can't add tags |
| TQ2 | How are a course's tags stored? | A) A new table, one row per course and tag (the database enforces "no duplicate tag"; one more table) · B) A text list column on courses (no new table; the three-tag limit and duplicates are harder to enforce in SQL) | A, because moving tags out of a column later means migrating data |

## Major changes
| Change | Why | Can it be undone? |
|---|---|---|
| New table linking courses to tags, deleted with the course | AC-1 · Admin tags a course, TQ2 | Yes: the migration only adds; dropping the table removes the feature's data |
| The learner course list gets a topic filter | AC-4 · Learner filters by tag | Yes: with no tag chosen the list is the same as today |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | A table linking a course to its tags, one row per course and tag (AC-1, AC-3) | seen: pages are linked to courses the same way |
| Domain | A rule: a tag must be one of the four, and a course has at most three (AC-2 · At most three tags) | assumed |
| Data | Add and remove a tag in one transaction that re-checks the limit; the learner list reads tags and filters by one, Live only (AC-4, AC-5) | seen: the learner list already filters on Live in SQL |
| Actions | The admin's add and remove tag actions validate the tag; the data function re-checks the limit | seen: guarded writes lock the course first |
| UI | Admin: tag picker and remove buttons on the course page. Learner: a topic filter above the course list | decide: Q1 |

Admins get one new control on the course page. Learners get a filter above the list. The risky part is the three-tag limit holding under two quick clicks, so it's checked in the database transaction.

## Spikes needed
None needed.

## Risks
| Risk | What we do |
|---|---|
| Two quick clicks add a fourth tag | The data function locks the course and re-counts inside one transaction (R2, R5); a data test adds two tags at once to a course with two |
| The filter shows a Draft course | The filtered read keeps the Live filter in SQL (R7); a data test tags a Draft course and filters |
| A made-up tag is sent to the action directly | The action and the domain rule accept only the four tags (R4, R3) |
+1 more risk in the appendix

All three are "the server must decide", so each has its own test.

## Assumptions: check these
- Four tags are enough for now. If wrong, the fixed list grows; no other change.
- Learners filter by one tag at a time. If wrong, the filter and the read change.

## Not doing
- Admins creating or renaming tags.
- Filtering by more than one tag.
- Considered, not acting: tag counts next to each filter option. Not asked for.

## Changed since v1
- Q1 answered: remembered in the address bar (B). TQ1: fixed list in code (A). TQ2: a new table (A).

---
## Appendix: builder view

### Technical decisions
| Decision | Reason | Alternatives considered |
|---|---|---|
| `addTag` and `removeTag` copy the guarded write: lock the course, count, write | It's the agreed pattern for a guarded write (R2, R5) | A check in the action only: rejected, the action isn't the last line of defence (R5) |
| `listLiveCourses` gains an optional tag instead of a second list function | One read for the course list, with the Live filter kept in one place (R7) | A separate `listLiveCoursesByTag`: two copies of the Live filter could drift |

### How each AC is met
- AC-1 · Admin tags a course: `addTag` inserts a row; data test adds a tag and reads it back.
- AC-2 · At most three tags: `canAddTag` in the domain plus the re-count inside `addTag`'s transaction; unit tests for 2 and 3 tags, data test adds two at once to a course with two.
- AC-3 · Admin removes a tag: `removeTag` deletes the row; data test.
- AC-4 · Learner filters by tag: `listLiveCourses` with a tag; the filter value lives in the address bar (Q1); browser test picks a topic, reloads, and still sees it.
- AC-5 · Filter shows Live courses only: the Live filter stays in the SQL; data test tags a Draft course and filters.

### Evidence
| Claim | Where (path → name) | Verifier |
|---|---|---|
| Pages are linked to their course by a foreign key | db/migrations/001_core.sql → course_pages | confirmed |
| The learner list filters on Live in SQL | lib/data/learning.ts → listLiveCourses | confirmed |
| A write that checks a rule locks the course first | lib/data/courses.ts → setCourseStatus | confirmed |

### More risks
| Risk | What we do |
|---|---|
| A course is deleted while a learner has its tag filter open | Tags are deleted with the course (on delete cascade); the list simply no longer shows it |

### Details
- New migration `002_course_tags.sql`: `course_tags (course_id references courses on delete cascade, tag text check (tag in (...)), primary key (course_id, tag))` (R9, R12).
- `TAGS` and `canAddTag(current)` in a new `lib/domain/tags.ts` with unit tests (R3).
- `addTag` and `removeTag` in `lib/data/courses.ts`: one `sql.begin`, select the course `for update`, count tags, insert (R2, R5). `listLiveCourses` gains an optional tag (R7).

### Rejected or corrected findings
- none
