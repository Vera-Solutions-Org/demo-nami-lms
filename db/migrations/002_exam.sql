-- 002_exam.sql: a course's exam, and the score on a completion. Adds only; no existing row changes.

-- One row per question, numbered 1..5 within a course. A save replaces all of a course's questions in one
-- transaction (saveExam), so the ids change on every save. "At least one question" is checked in code
-- (validateExam, and the go-live count), since a table can't require a row to exist.
create table exam_questions (
  id              serial primary key,
  course_id       int    not null references courses (id) on delete cascade,
  position        int    not null check (position between 1 and 5),
  prompt          text   not null,
  options         text[] not null check (cardinality(options) = 4),
  correct_option  int    not null check (correct_option between 0 and 3),
  unique (course_id, position)
);

-- Questions right and questions asked, set by submitting an exam. Both null means the course was completed
-- with the Complete button.
alter table course_completions
  add column exam_correct int,
  add column exam_total   int,
  add constraint course_completions_exam_score check (
    (exam_correct is null and exam_total is null)
    or (exam_total between 1 and 5 and exam_correct between 0 and exam_total)
  );
