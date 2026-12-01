import "server-only";
import { connection } from "next/server";
import { sql } from "@/lib/db";

export async function getFacilitator(email: string) {
  await connection();
  const [row] = await sql<{ id: number; fullName: string }[]>`
    select id, full_name as "fullName" from people where email = ${email} and role = 'facilitator'`;
  return row ?? null;
}

export interface FacilitatorSession {
  sessionId: number;
  courseTitle: string;
  title: string;
  startsAt: Date;
  location: string;
  capacity: number;
  registeredCount: number;
}

/** The facilitator's sessions from the last 30 days and all upcoming ones. */
export async function getFacilitatorSessions(facilitatorId: number): Promise<FacilitatorSession[]> {
  await connection();
  return sql<FacilitatorSession[]>`
    select s.id as "sessionId", c.title as "courseTitle", s.title, s.starts_at as "startsAt", s.location, s.capacity,
           (select count(*) from session_registrations r where r.session_id = s.id)::int as "registeredCount"
    from live_sessions s
    join courses c on c.id = s.course_id
    where s.facilitator_id = ${facilitatorId} and s.starts_at > now() - interval '30 days'
    order by s.starts_at desc`;
}

export interface RosterEntry {
  learnerId: number;
  fullName: string;
  registeredAt: Date;
  modulesCompleted: number;
  moduleCount: number;
}

/** A session's roster (read-only today: attendance is taken on paper). */
export async function getSessionRoster(sessionId: number, facilitatorId: number) {
  await connection();
  const [session] = await sql<(FacilitatorSession & { courseId: number })[]>`
    select s.id as "sessionId", s.course_id as "courseId", c.title as "courseTitle", s.title, s.starts_at as "startsAt",
           s.location, s.capacity,
           (select count(*) from session_registrations r where r.session_id = s.id)::int as "registeredCount"
    from live_sessions s
    join courses c on c.id = s.course_id
    where s.id = ${sessionId} and s.facilitator_id = ${facilitatorId}`;
  if (!session) return null;
  const roster = await sql<RosterEntry[]>`
    select p.id as "learnerId", p.full_name as "fullName", r.registered_at as "registeredAt",
           (select count(*) from module_progress mp where mp.enrollment_id = e.id)::int as "modulesCompleted",
           (select count(*) from modules m where m.course_id = ${session.courseId})::int as "moduleCount"
    from session_registrations r
    join people p on p.id = r.learner_id
    join enrollments e on e.learner_id = p.id and e.course_id = ${session.courseId}
    where r.session_id = ${sessionId}
    order by p.full_name`;
  return { session, roster };
}
