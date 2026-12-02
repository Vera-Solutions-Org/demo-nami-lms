# Tech design: Course feedback
> Status: approved v2 · Approver: a senior engineer, reading the top once · Builder: Claude and the developer, using the appendix
> Reader test: 5/5 core and 6/7 own questions answered from the doc · 3 blocking spots: 2 fixed, 1 moved to Decisions, 0 rejected · 4 minor: 3 fixed
> Claims verified: 3/4 confirmed · 1 corrected · 0 made assumed

<!-- A worked example of the format for a made-up feature. Take its shape, not its content.
     Note the routing: product calls are business questions; the schema shape is a technical question because it's
     hard to reverse; the new table is also a major change; following the existing write pattern is a routine
     decision in the appendix; the minor gaps are assumptions with "If wrong". Nothing was decided silently. -->

## In short
Admins can't tell which courses volunteers find useful. After finishing a course, a learner can rate it from 1 to 5 and leave an optional comment. Admins see the ratings and comments on each course. Nothing changes for learners who skip it.

## Decisions needed

### Business questions
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Can a learner change their rating later? | A) No, one rating, final · B) Yes, the latest one counts | A, because the one-pager says "rate once", and it keeps results stable |
| Q2 | Do comments show the learner's name to admins? | A) Name shown · B) Anonymous | B, because the one-pager's goal is honest feedback |
| Q3 | How is the average shown to admins? | A) Whole stars · B) One decimal (4.3) · C) Two decimals | B, because whole stars hide real differences between courses; the spec doesn't say |
| Q4 | If a course goes back to Draft, what happens to its ratings? | A) Kept, admins still see them · B) Deleted | A, because they're the course's history; learners can't reach a Draft course anyway (R7) |

### Technical questions
| # | Question | Options and trade-offs | Recommended |
|---|---|---|---|
| TQ1 | Where is a rating stored? | A) A new table, one row per learner per course (clean, its own unique rule; one more table) · B) Columns on the completion row (no new table; mixes two facts, and "rated?" becomes "are the columns empty?") | A, because a rating is a separate fact with its own lifecycle, and moving it later means migrating data |

## Major changes
| Change | Why | Can it be undone? |
|---|---|---|
| New table for ratings | AC-3 · Only once, TQ1 | Yes: the migration only adds; dropping the table removes the feature's data |
| The learner's "done" page gets a rating step | AC-1 · Learner rates a finished course | Yes: the step is optional and can be removed without touching completions |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | A new table for ratings: one per learner per course, 1–5, optional comment (AC-3 · Only once) | decide: TQ1 |
| Data | Save a rating in one transaction that first checks the learner completed the course (AC-1 · Learner rates a finished course) | seen: the completion write locks and checks the same way |
| Domain | A rule: a rating is a whole number from 1 to 5; a comment is at most 500 characters (AC-2 · Rating is 1 to 5) | assumed |
| Actions | The learner's rate action validates input; the data function re-checks completion | seen |
| UI | Learner: a 1–5 picker on the "done" page. Admin: average and comments on the course page (AC-4 · Admin sees average) | decide: Q2 |

Learners see one new optional step after finishing. Admins see a new panel on each course. No existing screen changes otherwise, and courses with no ratings show "No ratings yet". How the average is shown waits on Q3.

## Spikes needed
| # | Question (and why reading can't answer it) | How to try it | Expected | Time box | If yes / if no | Result |
|---|---|---|---|---|---|---|
| S1 | Is one query for every course's average fast enough on the admin list? It depends on real timings, not the code | Seed 10,000 ratings locally, time the admin course list with and without an index on course_id | Under 50 ms with the index | 15 min | Yes: one query as designed · No: store a running average on the course | 12 ms with the index on PGlite: one query as designed |

## Risks
| Risk | What we do |
|---|---|
| A learner rates a course they never finished, by calling the action directly | The data function re-checks completion (R5); a data test calls it for an unfinished course |
| A double click stores two ratings | A unique constraint on learner + course; the second insert is ignored (R9); a data test submits twice |
| A comment holds HTML that runs in the admin's browser | Comments are plain text, rendered as text, never as HTML (R10) |
+2 more risks in the appendix

The top three are all "the server must decide", which is why each has its own test.

## Assumptions: check these
- Admins only need the ratings and the comments, not charts. If wrong, a reporting task is added.
- A comment is a short note: 500 characters is enough. If wrong, the domain rule's limit changes.

## Not doing
- Editing or deleting ratings (Q1).
- Email notifications about new feedback.
- Considered, not acting: learners can't see a list of everything they've rated. Not asked for.

## Changed since v1
- Q1 answered: ratings are final (A). Q2: anonymous (B). Q3: one decimal (B). Q4: kept (A). TQ1: a new table (A).
- S1 run by the developer: 12 ms, so the average stays one query.

---
## Appendix: builder view

### Technical decisions
| Decision | Reason | Alternatives considered |
|---|---|---|
| `rateCourse` copies the completion write: lock, check, insert | It's the agreed pattern for a guarded write (R2, R5) | A check in the action only: rejected, the action isn't the last line of defence (R5) |
| Ratings get their own data file, `lib/data/ratings.ts` | One file per area, as in `architecture.md` | Adding to `learning.ts`: it already holds the reader's reads |

### How each AC is met
- AC-1 · Learner rates a finished course: `rateCourse` checks the completion inside its transaction; data test "AC-1 · rates a finished course".
- AC-2 · Rating is 1 to 5: `validRating` in the domain; unit tests for 0, 6 and 2.5.
- AC-3 · Only once: the unique constraint plus `on conflict do nothing`; data test submits twice.
- AC-4 · Admin sees average: one grouped query on the admin course page; browser test checks "4.3".

### Evidence
| Claim | Where (path → name) | Verifier |
|---|---|---|
| Completions are one row per learner per course, enforced by a unique constraint | db/migrations/001_core.sql → course_completions | confirmed |
| The completion write locks the course and checks it is Live inside one transaction | lib/data/learning.ts → completeCourse | confirmed |
| The learner action validates the slug with a shared schema; other input has no shared schema yet | app/learn/actions.ts → completeCourseAction | corrected |
| The admin course page reads its data in one place | app/admin/courses/[id]/page.tsx → getCourseForAdmin | confirmed |

### More risks
| Risk | What we do |
|---|---|
| A very long comment breaks the admin panel's layout | The domain rule caps comments at 500 characters (R3) |
| An admin opens the panel while a rating is being saved | Reads are dynamic; the panel shows the new rating on the next refresh |

### Details
- New migration `002_course_ratings.sql`: `course_ratings (course_id, learner_id, stars int check (stars between 1 and 5), comment text, created_at)`, `unique (course_id, learner_id)` (R9, R12).
- `rateCourse(slug, learnerId, input)` in a new `lib/data/ratings.ts`: one `sql.begin`; select the completion `for update`; if none, return a reason; insert with `on conflict do nothing` (R2, R5, R9). Data tests in `lib/data/ratings.test.ts`.
- `validRating` in `lib/domain/rating.ts` with unit tests: rejects 0, 6, 2.5 and comments over 500 characters (R3).

### Rejected or corrected findings
- Verifier, wrong claim: "the learner action validates input with the shared schemas" was only half true: it validates the slug with a shared schema, but the rating input will need its own schema. Corrected in What changes (Actions) and Details.
- Reader, minor: "panel" was unclear; now "the ratings panel on the admin course page".
