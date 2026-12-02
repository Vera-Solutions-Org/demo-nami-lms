# Tech design: Course tags
> Status: approved v2 · Reader: tech lead, reading once to approve
> Reader test: 5/5 core and 4/5 own questions answered from the doc · 2 unclear spots: 2 fixed, 0 moved to Questions, 0 rejected

## In short
Learners can't find courses on one topic. Admins give each course up to three tags from a fixed list of four, and learners filter the course list by one tag. Courses without tags still show under "All topics". Nothing else changes for learners.

## Questions for you
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Where does the tag list live? | A) In the code, as a fixed list · B) In a database table | A, because the one-pager says the list is fixed and admins can't add tags |
| Q2 | Does the filter remember the learner's choice? | A) No, "All topics" each visit · B) Yes, in the address bar | B, because a learner can share or reload a filtered list |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | A table linking a course to its tags, one row per course and tag (AC-1, AC-3) | seen: pages are linked to courses the same way |
| Domain | A rule: a tag must be one of the four, and a course has at most three (AC-2 · At most three tags) | assumed |
| Data | Add and remove a tag in one transaction that re-checks the limit; the learner list reads tags and filters by one, Live only (AC-4, AC-5) | seen: the learner list already filters on Live in SQL |
| Actions | The admin's add and remove tag actions validate the tag; the data function re-checks the limit | seen |
| UI | Admin: tag picker and remove buttons on the course page. Learner: a topic filter above the course list | decide: Q2 |

Admins get one new control on the course page. Learners get a filter above the list. The risky part is the three-tag limit holding under two quick clicks, so it's checked in the database transaction.

## Risks
| Risk | What we do |
|---|---|
| Two quick clicks add a fourth tag | The data function locks the course and re-counts inside one transaction (R2, R5); a data test adds two tags at once to a course with two |
| The filter shows a Draft course | The filtered read keeps the Live filter in SQL (R7); a data test tags a Draft course and filters |
| A made-up tag is sent to the action directly | The action and the domain rule accept only the four tags (R4, R3) |

## Assumptions: check these
- Four tags are enough for now. If wrong, the fixed list grows; no other change.
- Learners filter by one tag at a time. If wrong, the filter and the read change.

## Not doing
- Admins creating or renaming tags.
- Filtering by more than one tag.
- Considered, not acting: tag counts next to each filter option. Not asked for.

## Changed since v1
- Q1 answered: fixed list in code (A). Q2: remembered in the address bar (B).

---
## Appendix: for Claude and deep readers

### Evidence
| Claim | Where (path → name) |
|---|---|
| Pages are linked to their course by a foreign key | db/migrations/001_core.sql → course_pages |
| The learner list filters on Live in SQL | lib/data/learning.ts → listLiveCourses |
| A write that checks a rule locks the course first | lib/data/courses.ts → setCourseStatus |

### Decisions in detail
- New migration `002_course_tags.sql`: `course_tags (course_id references courses on delete cascade, tag text check (tag in (...)), primary key (course_id, tag))` (R9, R12).
- `TAGS` and `canAddTag(current)` in a new `lib/domain/tags.ts` with unit tests (R3).
- `addTag` and `removeTag` in `lib/data/courses.ts`: one `sql.begin`, select the course `for update`, count tags, insert (R2, R5). `listLiveCourses` gains an optional tag (R7).
- Alternative considered: a text array column on `courses`. Rejected: the limit and uniqueness are harder to enforce in SQL.

### Rejected reader findings
- none
