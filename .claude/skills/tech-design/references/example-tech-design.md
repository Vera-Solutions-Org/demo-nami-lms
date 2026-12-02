# Tech design: Course feedback
> Status: approved v2 · Reader: tech lead, reading once to approve
> Reader test: 5/5 core and 6/7 own questions answered from the doc · 3 unclear spots: 2 fixed, 1 moved to Questions, 0 rejected

<!-- A worked example of the format for a made-up feature. Take its shape, not its content. -->

## In short
Admins can't tell which courses volunteers find useful. After finishing a course, a learner can rate it from 1 to 5 and leave an optional comment. Admins see the average and the comments on each course. Nothing changes for learners who skip it.

## Questions for you
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Can a learner change their rating later? | A) No, one rating, final · B) Yes, the latest one counts | A, because the one-pager says "rate once", and it keeps the average stable |
| Q2 | Do comments show the learner's name to admins? | A) Name shown · B) Anonymous | B, because the one-pager's goal is honest feedback |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | A new table for ratings: one per learner per course, 1–5, optional comment | seen: completions are stored the same way |
| Data | Save a rating in one transaction that first checks the learner completed the course | seen: the completion write locks and checks the same way |
| Domain | A rule: a rating is a whole number from 1 to 5; a comment is at most 500 characters | assumed |
| Actions | The learner's rate action re-checks completion on the server | seen |
| UI | Learner: a 1–5 picker on the "done" page. Admin: average and comments on the course page | decide: Q2 |

Learners see one new optional step after finishing. Admins see a new panel on each course. No existing screen changes otherwise, and courses with no ratings show "No ratings yet".

## Risks
| Risk | What we do |
|---|---|
| A learner rates a course they never finished, by calling the action directly | The save re-checks completion on the server (R5); a test calls it for an unfinished course |
| A double click stores two ratings | A unique constraint on learner + course; the second insert is ignored (R9) |
| A comment holds HTML that runs in the admin's browser | Comments are plain text, rendered as text, never as HTML (R10) |
+2 more risks in the appendix

The top three are all "the server must decide", which is why each has its own test.

## Assumptions: check these
- One rating per learner per course, not per attempt. If wrong, the table and Q1 change.
- Admins only need the average and the list, not charts. If wrong, a reporting task is added.

## Not doing
- Editing or deleting ratings (pending Q1).
- Email notifications about new feedback.
- Considered, not acting: learners can't see a list of everything they've rated. Not asked for.

## Changed since v1
- Q1 answered: ratings are final (A). Q2 answered: anonymous (B).

---
## Appendix: for Claude and deep readers

### Evidence
| Claim | Where (path → name) |
|---|---|
| Completions are one row per learner per course, enforced by a unique constraint | db/migrations/001_core.sql → course_completions |
| The completion write checks the course is Live inside one transaction | lib/data/learning.ts → completeCourse |
| The learner action validates input and re-checks on the server | app/learn/actions.ts → completeCourseAction |

### More risks
| Risk | What we do |
|---|---|
| A course is set back to Draft after ratings exist | Ratings stay; admins still see them; learners can't reach the course (R7) |
| The average is shown to two decimals and confuses people | Round to one decimal in a domain function with a test (R3) |

### Decisions in detail
- New migration `002_course_ratings.sql`: `course_ratings (course_id, learner_id, stars int check (stars between 1 and 5), comment text, created_at)`, `unique (course_id, learner_id)` (R9, R12).
- `rateCourse(slug, learnerId, input)` in a new `lib/data/ratings.ts`: one `sql.begin`; select the completion `for update`; if none, return a reason; insert with `on conflict do nothing` (R2, R9).
- `validRating` in `lib/domain/rating.ts` with tests: rejects 0, 6, 2.5 and comments over 500 characters (R3).
- Alternative considered: storing the rating on `course_completions`. Rejected: it mixes two facts in one row and makes "rated?" ambiguous.

### Rejected reader findings
- none
