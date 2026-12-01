import "server-only";
import { connection } from "next/server";
import { sql } from "@/lib/db";

export async function getCoordinator(email: string) {
  await connection();
  const [row] = await sql<{ id: number; fullName: string }[]>`
    select id, full_name as "fullName" from people where email = ${email} and role = 'coordinator'`;
  return row ?? null;
}

export interface CourseSummary {
  courseId: number;
  title: string;
  enrolled: number;
  finishedModules: number;
  completed: number;
}

export async function getCourseSummaries(): Promise<CourseSummary[]> {
  await connection();
  return sql<CourseSummary[]>`
    with counts as (
      select e.id, e.course_id, e.completed_at,
             (select count(*) from module_progress mp where mp.enrollment_id = e.id) as done,
             (select count(*) from modules m where m.course_id = e.course_id) as total
      from enrollments e
    )
    select c.id as "courseId", c.title,
           count(x.id)::int as enrolled,
           count(x.id) filter (where x.done >= x.total)::int as "finishedModules",
           count(x.id) filter (where x.completed_at is not null)::int as completed
    from courses c
    left join counts x on x.course_id = c.id
    group by c.id, c.title
    order by c.id`;
}

export interface PendingCompletion {
  enrollmentId: number;
  learnerName: string;
  courseTitle: string;
  sessionStartsAt: Date | null;
}

/**
 * Learners who finished every module of a course with a live session but have no completion recorded.
 * Today the coordinator records these by hand from the facilitators' emailed attendance sheets.
 */
export async function getPendingCompletions(): Promise<PendingCompletion[]> {
  await connection();
  return sql<PendingCompletion[]>`
    select e.id as "enrollmentId", p.full_name as "learnerName", c.title as "courseTitle",
           (select max(s.starts_at) from session_registrations r join live_sessions s on s.id = r.session_id
             where r.learner_id = e.learner_id and s.course_id = c.id and s.starts_at < now()) as "sessionStartsAt"
    from enrollments e
    join courses c on c.id = e.course_id and c.requires_live_session
    join people p on p.id = e.learner_id
    where e.completed_at is null
      and (select count(*) from module_progress mp where mp.enrollment_id = e.id)
          >= (select count(*) from modules m where m.course_id = c.id)
      and exists (select 1 from session_registrations r join live_sessions s on s.id = r.session_id
                  where r.learner_id = e.learner_id and s.course_id = c.id and s.starts_at < now())
    order by "sessionStartsAt" desc, p.full_name`;
}

/** Records a completion by hand, as the coordinator does today from emailed attendance sheets. */
export async function recordCompletion(enrollmentId: number, coordinatorId: number) {
  await sql.begin(async (tx) => {
    const [e] = await tx<{ learnerId: number; courseId: number; sessionId: number | null; startsAt: Date | null }[]>`
      update enrollments set completed_at = now(), completed_by = ${coordinatorId}
      where id = ${enrollmentId} and completed_at is null
      returning learner_id as "learnerId", course_id as "courseId",
        (select s.id from session_registrations r join live_sessions s on s.id = r.session_id
          where r.learner_id = enrollments.learner_id and s.course_id = enrollments.course_id and s.starts_at < now()
          order by s.starts_at desc limit 1) as "sessionId",
        (select max(s.starts_at) from session_registrations r join live_sessions s on s.id = r.session_id
          where r.learner_id = enrollments.learner_id and s.course_id = enrollments.course_id and s.starts_at < now()) as "startsAt"`;
    if (!e) return;
    await tx`insert into analytics.events (event_name, learner_id, course_id, session_id, occurred_at, recorded_at, props)
      values ('session_attended', ${e.learnerId}, ${e.courseId}, ${e.sessionId}, ${e.startsAt ?? new Date()}, now(),
              ${tx.json({ recorded_by: "coordinator" })}),
             ('course_completed', ${e.learnerId}, ${e.courseId}, null, now(), now(), '{}'::jsonb)`;
  });
}
