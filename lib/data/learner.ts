import "server-only";
import { connection } from "next/server";
import { sql } from "@/lib/db";

// Every read calls connection() first, so it runs per request and never during prerendering.

export interface LearnerCourse {
  enrollmentId: number;
  courseId: number;
  slug: string;
  title: string;
  requiresLiveSession: boolean;
  moduleCount: number;
  modulesCompleted: number;
  completedAt: Date | null;
}

export async function getLearner(email: string) {
  await connection();
  const [row] = await sql<{ id: number; fullName: string }[]>`
    select id, full_name as "fullName" from people where email = ${email} and role = 'learner'`;
  return row ?? null;
}

export async function getLearnerCourses(learnerId: number): Promise<LearnerCourse[]> {
  await connection();
  return sql<LearnerCourse[]>`
    select e.id as "enrollmentId", c.id as "courseId", c.slug, c.title,
           c.requires_live_session as "requiresLiveSession",
           (select count(*) from modules m where m.course_id = c.id)::int as "moduleCount",
           (select count(*) from module_progress mp where mp.enrollment_id = e.id)::int as "modulesCompleted",
           e.completed_at as "completedAt"
    from enrollments e
    join courses c on c.id = e.course_id
    where e.learner_id = ${learnerId}
    order by e.enrolled_at desc`;
}

export interface CourseModule {
  moduleId: number;
  position: number;
  title: string;
  minutes: number;
  completedAt: Date | null;
}

export async function getCourseForLearner(learnerId: number, slug: string) {
  await connection();
  const [course] = await sql<(LearnerCourse & { description: string })[]>`
    select e.id as "enrollmentId", c.id as "courseId", c.slug, c.title, c.description,
           c.requires_live_session as "requiresLiveSession",
           (select count(*) from modules m where m.course_id = c.id)::int as "moduleCount",
           (select count(*) from module_progress mp where mp.enrollment_id = e.id)::int as "modulesCompleted",
           e.completed_at as "completedAt"
    from courses c
    join enrollments e on e.course_id = c.id and e.learner_id = ${learnerId}
    where c.slug = ${slug}`;
  if (!course) return null;
  const modules = await sql<CourseModule[]>`
    select m.id as "moduleId", m.position, m.title, m.minutes, mp.completed_at as "completedAt"
    from modules m
    left join module_progress mp on mp.module_id = m.id and mp.enrollment_id = ${course.enrollmentId}
    where m.course_id = ${course.courseId}
    order by m.position`;
  return { ...course, modules };
}

export interface LearnerSession {
  sessionId: number;
  courseTitle: string;
  title: string;
  startsAt: Date;
  location: string;
  capacity: number;
  facilitatorName: string;
  registeredCount: number;
  isRegistered: boolean;
}

/**
 * Marks one module complete. Returns the course's progress after the write,
 * so the caller can apply the completion rule (lib/domain/course-status.ts).
 */
export async function completeModule(learnerId: number, slug: string, position: number) {
  return sql.begin(async (tx) => {
    const [target] = await tx<{ enrollmentId: number; courseId: number; moduleId: number }[]>`
      select e.id as "enrollmentId", c.id as "courseId", m.id as "moduleId"
      from courses c
      join enrollments e on e.course_id = c.id and e.learner_id = ${learnerId}
      join modules m on m.course_id = c.id and m.position = ${position}
      where c.slug = ${slug}`;
    if (!target) return null;
    const inserted = await tx`
      insert into module_progress (enrollment_id, module_id) values (${target.enrollmentId}, ${target.moduleId})
      on conflict do nothing returning module_id`;
    if (inserted.length) {
      await tx`insert into analytics.events (event_name, learner_id, course_id, module_position, occurred_at, recorded_at)
        values ('module_completed', ${learnerId}, ${target.courseId}, ${position}, now(), now())`;
    }
    const [state] = await tx<{ moduleCount: number; modulesCompleted: number; requiresLiveSession: boolean }[]>`
      select (select count(*) from modules m where m.course_id = c.id)::int as "moduleCount",
             (select count(*) from module_progress mp where mp.enrollment_id = ${target.enrollmentId})::int as "modulesCompleted",
             c.requires_live_session as "requiresLiveSession"
      from courses c where c.id = ${target.courseId}`;
    return { ...target, ...state };
  });
}

/** Sets the completion date and logs the event. No-op if already completed. */
export async function markEnrollmentCompleted(enrollmentId: number, learnerId: number, courseId: number) {
  await sql.begin(async (tx) => {
    const done = await tx`update enrollments set completed_at = now() where id = ${enrollmentId} and completed_at is null returning id`;
    if (done.length) {
      await tx`insert into analytics.events (event_name, learner_id, course_id, occurred_at, recorded_at)
        values ('course_completed', ${learnerId}, ${courseId}, now(), now())`;
    }
  });
}

export async function getSessionForRegistration(sessionId: number, learnerId: number) {
  const [row] = await sql<{ courseId: number; startsAt: Date; capacity: number; registeredCount: number; alreadyRegistered: boolean; enrolled: boolean }[]>`
    select s.course_id as "courseId", s.starts_at as "startsAt", s.capacity,
           (select count(*) from session_registrations r where r.session_id = s.id)::int as "registeredCount",
           exists (select 1 from session_registrations r where r.session_id = s.id and r.learner_id = ${learnerId}) as "alreadyRegistered",
           exists (select 1 from enrollments e where e.course_id = s.course_id and e.learner_id = ${learnerId}) as "enrolled"
    from live_sessions s where s.id = ${sessionId}`;
  return row ?? null;
}

export async function createRegistration(sessionId: number, learnerId: number, courseId: number) {
  await sql.begin(async (tx) => {
    await tx`insert into session_registrations (session_id, learner_id) values (${sessionId}, ${learnerId}) on conflict do nothing`;
    await tx`insert into analytics.events (event_name, learner_id, course_id, session_id, occurred_at, recorded_at)
      values ('session_registered', ${learnerId}, ${courseId}, ${sessionId}, now(), now())`;
  });
}

/** Live sessions for courses the learner is enrolled in: upcoming ones, plus any they registered for. */
export async function getSessionsForLearner(learnerId: number): Promise<LearnerSession[]> {
  await connection();
  return sql<LearnerSession[]>`
    select s.id as "sessionId", c.title as "courseTitle", s.title, s.starts_at as "startsAt", s.location, s.capacity,
           f.full_name as "facilitatorName",
           (select count(*) from session_registrations r where r.session_id = s.id)::int as "registeredCount",
           exists (select 1 from session_registrations r where r.session_id = s.id and r.learner_id = ${learnerId}) as "isRegistered"
    from live_sessions s
    join courses c on c.id = s.course_id
    join people f on f.id = s.facilitator_id
    join enrollments e on e.course_id = s.course_id and e.learner_id = ${learnerId}
    where s.starts_at > now()
       or exists (select 1 from session_registrations r where r.session_id = s.id and r.learner_id = ${learnerId})
    order by s.starts_at`;
}
