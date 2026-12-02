# Schema: what the tables mean

> **Purpose:** meanings and invariants the SQL can't show. Columns and types live in `db/migrations/`.
> **Read by:** code-explorer, build-feature (when a task changes the database) · **Owner:** @eng-leads
> **Not here:** how to write a migration → R12 in `coding-rules.md` and `.claude/rules/database.md` · column lists → `db/migrations/*.sql`

<!-- Maintainers: update in the same change as the migration that makes it true (R12). Meanings only. -->

| Table | Means | Invariants and gotchas |
|---|---|---|
| `people` | The demo personas and fictional learners. `role` is `admin` or `learner` | Looked up by email on every request (`requirePersona`). Seeded only; the app never creates people |
| `courses` | A course. `status` `draft` = only admins see it; `live` = learners see it | `slug` is unique and fixed when the course is created (`createCourse` adds `-2`, `-3`… on clashes). A Live course must pass `canGoLive` at all times (R6) |
| `course_pages` | The ordered pages of a course: a header and sanitised HTML (`body_html`) | `position` runs 1..N with no gaps; the unique check is **deferred** to the end of the transaction so two pages can swap. Any write that removes a page renumbers the rest |
| `course_completions` | A learner finished a course; the only learning record we keep. `correct_count` / `question_count` are the learner's exam score: right out of total | One row per learner per course (`unique`), so a second completion is ignored, never stored twice (R9). No partial progress is ever stored. Score columns are both set or both empty; empty = completed before the course had an exam (Q2 A in `specs/exam/tech-design.md`). A score never changes after it's stored, even if the exam is edited |
| `exam_questions` | A course's exam questions, numbered 1..N by `position`, plain text up to 500 characters. A course "has an exam" when it has at least one row here; there's no separate exams table | 1–5 per course, checked by `validateExam` inside `saveExam`, not by the database. Saving an exam deletes the course's questions and inserts the new ones, so ids change on every save |
| `exam_options` | The four answers to one exam question, numbered 1..4 by `position`; `is_correct` marks the right one | At most one correct per question is a partial unique index; "exactly four" and "exactly one correct" are checked by `validateExam`. `is_correct` must never reach a learner's browser (R8) |
| `schema_migrations` | Which migration files have run on this database | Written by `db/scripts/lib.mjs`, never by the app |
