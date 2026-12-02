-- 002_exams.sql: a course's exam, and the score on a completion. Only adds; existing rows don't change.

-- A course has an exam when it has at least one question. Questions are numbered 1..N within a course.
create table exam_questions (
  id         serial primary key,
  course_id  int  not null references courses (id) on delete cascade,
  position   int  not null check (position > 0),
  text       text not null check (length(text) between 1 and 500),
  unique (course_id, position)
);

-- Four answers per question, numbered 1..4. "Exactly four" and "exactly one correct" are checked by
-- validateExam inside the save; the database adds that at most one answer per question is correct.
create table exam_options (
  id           serial primary key,
  question_id  int     not null references exam_questions (id) on delete cascade,
  position     int     not null check (position between 1 and 4),
  text         text    not null check (length(text) between 1 and 500),
  is_correct   boolean not null,
  unique (question_id, position)
);

create unique index exam_options_one_correct on exam_options (question_id) where is_correct;

-- The learner's score, stored with the completion. Both empty for completions from before exams.
alter table course_completions
  add column correct_count  int,
  add column question_count int,
  add constraint course_completions_score_both check ((correct_count is null) = (question_count is null)),
  add constraint course_completions_question_count check (question_count between 1 and 5),
  add constraint course_completions_correct_count check (correct_count between 0 and question_count);
