-- 002_analytics.sql
-- Product analytics events, kept in their own schema so a read-only role
-- (used by the analytics MCP server) can be limited to this schema only.

create schema analytics;

create table analytics.events (
  id               bigserial primary key,
  event_name       text not null,
  learner_id       int,
  course_id        int,
  session_id       int,
  module_position  int,
  occurred_at      timestamptz not null,   -- when it happened
  recorded_at      timestamptz not null,   -- when it reached the system (can lag, e.g. back-filled attendance)
  props            jsonb not null default '{}'::jsonb
);

create index on analytics.events (event_name, occurred_at);
create index on analytics.events (learner_id);
