# Schema: what the tables mean

> **Purpose:** meanings and invariants the SQL can't show. Columns and types live in `db/migrations/`.
> **Read by:** code-explorer, build-feature (when a task changes the database) · **Owner:** @eng-leads
> **Not here:** how to write a migration → R12 in `coding-rules.md` and `.claude/rules/database.md` · column lists → `db/migrations/*.sql`

<!-- Maintainers: update in the same change as the migration that makes it true (R12). Meanings only. -->

| Table | Means | Invariants and gotchas |
|---|---|---|
| `people` | The demo personas and fictional learners. `role` is `admin` or `learner` | Looked up by email on every request (`requirePersona`). Seeded only; the app never creates people |
| `courses` | A course. `status` `draft` = only admins see it; `live` = learners see it | `slug` is unique and fixed when the course is created (`createCourse` adds `-2`, `-3`… on clashes). A Live course must pass `canGoLive` at all times (R6), with one recorded exception: "A course Live before the Exam feature may stay Live without an exam; setting any course Live needs one, and an exam can't be removed from a Live course." (withdrawn once every Live course has an exam) |
| `course_pages` | The ordered pages of a course: a header and sanitised HTML (`body_html`) | `position` runs 1..N with no gaps; the unique check is **deferred** to the end of the transaction so two pages can swap. Any write that removes a page renumbers the rest |
| `course_completions` | A learner finished a course; the only learning record we keep. `exam_correct` / `exam_total`: questions right and questions asked when the course was completed by submitting its exam; both null = completed with the Complete button | One row per learner per course (`unique`), so a second completion is ignored, never stored twice (R9). No partial progress is ever stored. The score is stored as counts; the percentage is computed when shown (`scorePercent`), so rounding can change without touching data |
| `exam_questions` | A course's exam: one row per question, `position` 1–5, a `prompt`, exactly four `options` and `correct_option` (0–3, the index of the correct one) | Saved whole by `saveExam` (delete and re-insert in one transaction), so ids change on every save and mark "the exam changed". "At least one question" is checked in code (`validateExam`, go-live count), not by the table. There is no delete-exam write, so a Live course never loses its exam (R6 exception). The correct option never leaves the server for learners (R8) |
| `schema_migrations` | Which migration files have run on this database | Written by `db/scripts/lib.mjs`, never by the app |
