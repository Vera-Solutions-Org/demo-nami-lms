-- 001_core.sql: Stepladder core tables. All people and data are fictional.

create table people (
  id         serial primary key,
  full_name  text not null,
  email      text not null unique,
  role       text not null check (role in ('admin', 'learner'))
);

create table courses (
  id          serial primary key,
  slug        text not null unique,
  title       text not null,
  summary     text not null default '',
  status      text not null default 'draft' check (status in ('draft', 'live')),
  created_by  int  not null references people (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Pages are numbered 1..N within a course. The unique check is deferred to the end of the
-- transaction so two pages can swap positions.
create table course_pages (
  id          serial primary key,
  course_id   int  not null references courses (id) on delete cascade,
  position    int  not null check (position > 0),
  header      text not null,
  body_html   text not null,
  updated_at  timestamptz not null default now(),
  constraint course_pages_position_unique unique (course_id, position) deferrable initially deferred
);

-- One row per learner per course. Progress through the pages is never stored.
create table course_completions (
  id            serial primary key,
  course_id     int not null references courses (id) on delete cascade,
  learner_id    int not null references people (id),
  completed_at  timestamptz not null default now(),
  unique (course_id, learner_id)
);

create index on course_completions (learner_id);
