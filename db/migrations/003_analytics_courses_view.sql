-- 003_analytics_courses_view.sql
-- Course names for analytics, without giving the analytics role access to the public schema.
-- The view runs with its owner's rights, so a role with SELECT on analytics.* can read it.

create view analytics.courses as
  select id, slug, title, requires_live_session from public.courses;
