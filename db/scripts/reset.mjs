// npm run db:reset — DESTRUCTIVE: drops everything, re-applies migrations, re-seeds.
// Use it to return a demo database to the start state. Prints the story's funnel numbers.
import { connect, applyMigrations } from "./lib.mjs";
import { seed } from "../seed/seed.mjs";

const sql = connect();
try {
  await sql.unsafe("drop schema if exists analytics cascade; drop schema public cascade; create schema public;");
  const run = await applyMigrations(sql);
  console.log(`Applied: ${run.join(", ")}`);
  const counts = await seed(sql);
  console.log("Seeded:", counts);

  const [f] = await sql`
    with ir as (select e.id, e.completed_at from enrollments e join courses c on c.id = e.course_id where c.slug = 'interview-ready'),
         m4 as (select distinct mp.enrollment_id from module_progress mp join modules m on m.id = mp.module_id where m.position = 4)
    select count(*)::int as enrolled,
           round(100.0 * count(*) filter (where ir.id in (select enrollment_id from m4)) / count(*))::int as reached_module_4_pct,
           round(100.0 * count(*) filter (where ir.completed_at is not null) / count(*))::int as completed_pct
    from ir`;
  const [lag] = await sql`
    select round(extract(epoch from percentile_cont(0.5) within group (order by recorded_at - occurred_at)) / 86400, 1)::float as median_days
    from analytics.events where event_name = 'session_attended'`;
  console.log(`Interview Ready: ${f.enrolled} enrolled, ${f.reached_module_4_pct}% reached module 4, ${f.completed_pct}% completed. Median attendance-to-recorded lag: ${lag.median_days} days.`);
} finally {
  await sql.end();
}
