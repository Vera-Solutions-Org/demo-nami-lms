# Tech design: Course deadlines
> Status: draft v1 · Reader: tech lead, reading once to approve
> Reader test: 5/5 core and 5/6 own questions answered from the doc · 2 unclear spots: 2 fixed, 0 moved to Questions, 0 rejected

## In short
Volunteers find out too late that a safety course had to be finished before their first shift. Admins will set a due date on each course, and learners will see how many days are left on each course card, with overdue courses in red. Courses can't go Live without a due date. Nothing else in the learner's flow changes.

## Questions for you
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | When does the due day end, and in whose time zone? | A) Midnight in the organisation's time zone · B) Midnight UTC · C) Midnight in each learner's browser time | A, because volunteers and admins work in one city and the day should end when theirs does |
| Q2 | Courses that are Live today have no due date. What happens to them when this ships? | A) They stay Live until an admin edits them · B) They go back to Draft · C) We set a default date | A, because taking live training away from volunteers is worse than a missing date |
| Q3 | Can a learner still complete an overdue course? | A) Yes, it stays open and shows Overdue · B) No, completion is blocked | A, because the point is that volunteers finish the training |
| Q4 | How are part days counted in "Due in N days", and what shows on the due day itself? | A) Calendar days, "Due today" on the day · B) Round up hours to whole days | A, because AC-2 counts calendar days (12 to 15 March is 3) |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | A due date on each course, empty for courses that have none yet (AC-1 · Admin sets a due date) | decide: Q2 |
| Data | Setting a course Live re-checks the due date with the go-live rule in the same transaction | seen |
| Domain | The go-live rule also needs a due date; a pure function works out days left (AC-2 · Learner sees days left) | decide: Q4 |
| Actions | The admin's course form validates the date | assumed |
| UI | Learner course cards show "Due in N days" or "Overdue" in red (AC-3 · Overdue stands out); the admin form gets a date picker | decide: Q1 |

Learners see one new line on each course card. Admins see one new field. When a day ends waits on Q1.

## Risks
| Risk | What we do |
|---|---|
| An admin clears the due date of a Live course, leaving it Live without one | The data function re-runs the go-live rule on every write that touches the date (R6); a data test clears it |
| Days left is off by one around midnight | The days-left function is pure and unit-tested on both sides of midnight (R3) |
| A course goes Live without a due date through a direct action call | The rule runs in the data function, not the form (R5) |
+1 more risks in the appendix

All three are "the server decides", so each has its own test.

## Assumptions: check these
- One due date per course is enough. If wrong, due dates move to a per-learner table.

## Not doing
- Reminders by email or text.
- Different due dates per learner.

---
## Appendix: for Claude and deep readers

### Evidence
| Claim | Where (path → name) |
|---|---|
| Setting a course Live runs the go-live rule inside one transaction | lib/data/courses.ts → setCourseStatus |
| The go-live rule is a pure function | lib/domain/course.ts → canGoLive |

### More risks
| Risk | What we do |
|---|---|
| The catalogue query gets slower with the extra column | One column on an existing row; no new join |

### Decisions in detail
- Migration `002_course_due_dates.sql`: a nullable `due_on date` column on `courses` (R12).
- `canGoLive` takes the due date as well as the page count; `daysLeft(dueOn, today)` in `lib/domain/course.ts` with unit tests (R3).

### Rejected reader findings
- none
