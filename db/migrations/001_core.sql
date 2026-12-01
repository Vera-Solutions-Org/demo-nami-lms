-- 001_core.sql
-- Core Stepladder tables. All people and data are fictional (Launchpad Works).

create table people (
  id         serial primary key,
  full_name  text not null,
  email      text not null unique,
  role       text not null check (role in ('learner', 'facilitator', 'coordinator'))
);

create table courses (
  id                     serial primary key,
  slug                   text not null unique,
  title                  text not null,
  description            text not null,
  requires_live_session  boolean not null default false
);

create table modules (
  id         serial primary key,
  course_id  int  not null references courses (id),
  position   int  not null check (position > 0),
  title      text not null,
  minutes    int  not null check (minutes > 0),
  unique (course_id, position)
);

-- completed_at is set by a coordinator today (manual step, see coordinator screen).
create table enrollments (
  id            serial primary key,
  learner_id    int not null references people (id),
  course_id     int not null references courses (id),
  enrolled_at   timestamptz not null default now(),
  completed_at  timestamptz,
  completed_by  int references people (id),
  unique (learner_id, course_id)
);

create table module_progress (
  enrollment_id  int not null references enrollments (id) on delete cascade,
  module_id      int not null references modules (id),
  completed_at   timestamptz not null default now(),
  primary key (enrollment_id, module_id)
);

create table live_sessions (
  id                serial primary key,
  course_id         int  not null references courses (id),
  facilitator_id    int  not null references people (id),
  title             text not null,
  starts_at         timestamptz not null,
  duration_minutes  int  not null default 90 check (duration_minutes > 0),
  location          text not null,
  capacity          int  not null check (capacity > 0)
);

create table session_registrations (
  id             serial primary key,
  session_id     int not null references live_sessions (id),
  learner_id     int not null references people (id),
  registered_at  timestamptz not null default now(),
  unique (session_id, learner_id)
);

create index on enrollments (course_id);
create index on live_sessions (facilitator_id, starts_at);
create index on session_registrations (learner_id);
