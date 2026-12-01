// Seeds Stepladder with fictional data and matching analytics events.
// Deterministic: the same seed number gives the same people and story every time.
// Dates are relative to "now", so yesterday's workshop is always yesterday.
//
// The story the data tells (see specs/live-session-sign-off/):
// - About 80% of Interview Ready learners reach module 4, but only about 35% show as completed.
// - Facilitators take attendance on paper; the coordinator records completions by hand, days later.

import { PERSONAS, OTHER_FACILITATORS, FIRST_NAMES, LAST_NAMES } from "./people.mjs";

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function seed(sql, { now = new Date(), learners: learnerCount = 199 } = {}) {
  const rand = mulberry32(20261203);
  const between = (a, b) => a + rand() * (b - a);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const at = (ms) => new Date(ms);
  const nowMs = now.getTime();

  // ---------- people ----------
  const people = [];
  const add = (p) => (people.push({ id: people.length + 1, ...p }), people.length);
  const mayaId = add(PERSONAS.maya);
  const devId = add(PERSONAS.dev);
  const priyaId = add(PERSONAS.priya);
  const facilitatorIds = [devId, ...OTHER_FACILITATORS.map(add)];
  const learnerIds = [mayaId];
  for (let i = 0; i < learnerCount; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[Math.floor(i / FIRST_NAMES.length) % LAST_NAMES.length];
    learnerIds.push(add({ full_name: `${first} ${last}`, email: `${first}.${last}.${i}@example.org`.toLowerCase(), role: "learner" }));
  }

  // ---------- courses and modules ----------
  const courses = [
    { id: 1, slug: "interview-ready", title: "Interview Ready", requires_live_session: true,
      description: "Four short online modules, then a live mock-interview workshop with a volunteer facilitator." },
    { id: 2, slug: "resume-basics", title: "Resume Basics", requires_live_session: false,
      description: "Three online modules on writing a resume that gets read. No live session." },
  ];
  const modules = [
    { course_id: 1, position: 1, title: "Know your story", minutes: 25 },
    { course_id: 1, position: 2, title: "Answering common questions", minutes: 30 },
    { course_id: 1, position: 3, title: "Questions to ask the employer", minutes: 20 },
    { course_id: 1, position: 4, title: "Follow-up and thank-you notes", minutes: 15 },
    { course_id: 2, position: 1, title: "What employers scan for", minutes: 20 },
    { course_id: 2, position: 2, title: "Writing strong bullet points", minutes: 25 },
    { course_id: 2, position: 3, title: "Tailoring to a job post", minutes: 20 },
  ].map((m, i) => ({ id: i + 1, ...m }));
  const moduleId = (courseId, pos) => modules.find((m) => m.course_id === courseId && m.position === pos).id;

  // ---------- live sessions (Interview Ready mock-interview workshops) ----------
  const eveningOf = (daysFromNow) => {
    const d = new Date(nowMs + daysFromNow * DAY);
    d.setUTCHours(23, 0, 0, 0); // 6 pm US Eastern
    return d;
  };
  const sessions = [];
  const locations = ["Online (video call)", "Community Room B", "Online (video call)"];
  for (let d = -118, k = 0; d <= -6; d += 5, k++) {
    sessions.push({ course_id: 1, facilitator_id: facilitatorIds[k % 3], starts_at: eveningOf(d), location: locations[k % 3] });
  }
  const yesterdayIdx = sessions.push({ course_id: 1, facilitator_id: devId, starts_at: eveningOf(-1), location: "Online (video call)" }) - 1;
  sessions.push({ course_id: 1, facilitator_id: facilitatorIds[1], starts_at: eveningOf(2), location: "Community Room B" });
  sessions.push({ course_id: 1, facilitator_id: devId, starts_at: eveningOf(6), location: "Online (video call)" });
  sessions.push({ course_id: 1, facilitator_id: facilitatorIds[2], starts_at: eveningOf(13), location: "Community Room B" });
  sessions.forEach((s, i) => Object.assign(s, { id: i + 1, title: "Mock interview workshop", duration_minutes: 90, capacity: 15 }));
  const seats = new Map(sessions.map((s) => [s.id, 0]));

  // ---------- learner journeys ----------
  const enrollments = [];
  const progress = [];
  const registrations = [];
  const events = [];
  const ev = (event_name, occurredMs, extra = {}, recordedMs = occurredMs) =>
    events.push({ event_name, occurred_at: at(occurredMs), recorded_at: at(recordedMs), learner_id: null, course_id: null,
      session_id: null, module_position: null, props: {}, ...extra });
  const LAG_DAYS = [2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 10, 11, 12, 13, 15, 18, 21, 26];

  const firstSessionAfter = (ms) =>
    sessions.find((s) => s.starts_at.getTime() > ms + DAY && seats.get(s.id) < s.capacity && s.id - 1 !== yesterdayIdx);

  for (const learnerId of learnerIds.slice(1)) {
    const enrolledMs = nowMs - between(14, 120) * DAY;
    const enr = { id: enrollments.length + 1, learner_id: learnerId, course_id: 1, enrolled_at: at(enrolledMs), completed_at: null, completed_by: null };
    enrollments.push(enr);
    ev("course_enrolled", enrolledMs, { learner_id: learnerId, course_id: 1 });

    const reach = rand() < 0.82 ? 4 : Math.floor(rand() * 4); // most finish the online part
    let t = enrolledMs;
    let done = 0;
    for (let pos = 1; pos <= reach; pos++) {
      t += between(1, 3) * DAY;
      if (t > nowMs) break;
      progress.push({ enrollment_id: enr.id, module_id: moduleId(1, pos), completed_at: at(t) });
      ev("module_completed", t, { learner_id: learnerId, course_id: 1, module_position: pos });
      done = pos;
    }
    if (done < 4 || rand() < 0.08) continue; // 8% never register

    const regMs = t + between(0.5, 3) * DAY;
    if (regMs > nowMs) continue;
    const session = firstSessionAfter(regMs);
    if (!session) continue;
    seats.set(session.id, seats.get(session.id) + 1);
    registrations.push({ session_id: session.id, learner_id: learnerId, registered_at: at(regMs) });
    ev("session_registered", regMs, { learner_id: learnerId, course_id: 1, session_id: session.id });

    const startMs = session.starts_at.getTime();
    if (startMs > nowMs || rand() < 0.08) continue; // upcoming, or a no-show

    // Attended, on paper. It only reaches the system if the coordinator records it, days later.
    const viewsWhileWaiting = 1 + Math.floor(rand() * 4);
    const lost = rand() < 0.45; // the email never made it into the weekly batch
    const recordedMs = startMs + pick(LAG_DAYS) * DAY + between(1, 8) * HOUR;
    const recorded = !lost && recordedMs < nowMs;
    const waitEnd = recorded ? recordedMs : nowMs;
    for (let v = 0; v < viewsWhileWaiting; v++) {
      const vMs = between(startMs + 12 * HOUR, waitEnd);
      if (vMs < nowMs) ev("certificate_page_viewed", vMs, { learner_id: learnerId, course_id: 1, props: { status_shown: "in_progress" } });
    }
    if (!recorded && rand() < 0.3) {
      ev("support_ticket_created", between(startMs + 2 * DAY, nowMs), { learner_id: learnerId, course_id: 1, props: { topic: "where is my certificate" } });
    }
    if (recorded) {
      enr.completed_at = at(recordedMs);
      enr.completed_by = priyaId;
      ev("session_attended", startMs, { learner_id: learnerId, course_id: 1, session_id: session.id, props: { recorded_by: "coordinator" } }, recordedMs);
      ev("course_completed", recordedMs, { learner_id: learnerId, course_id: 1 });
      ev("certificate_page_viewed", recordedMs + between(1, 30) * HOUR, { learner_id: learnerId, course_id: 1, props: { status_shown: "completed" } });
      if (rand() < 0.8) ev("certificate_downloaded", recordedMs + between(2, 40) * HOUR, { learner_id: learnerId, course_id: 1 });
    }
  }

  // Yesterday's workshop (Dev's): Maya plus a handful of others who reached module 4 recently.
  const yesterday = sessions[yesterdayIdx];
  const mayaEnr = { id: enrollments.length + 1, learner_id: mayaId, course_id: 1, enrolled_at: at(nowMs - 30 * DAY), completed_at: null, completed_by: null };
  enrollments.push(mayaEnr);
  ev("course_enrolled", nowMs - 30 * DAY, { learner_id: mayaId, course_id: 1 });
  [24, 19, 12, 6].forEach((ago, i) => {
    progress.push({ enrollment_id: mayaEnr.id, module_id: moduleId(1, i + 1), completed_at: at(nowMs - ago * DAY) });
    ev("module_completed", nowMs - ago * DAY, { learner_id: mayaId, course_id: 1, module_position: i + 1 });
  });
  const yesterdayGroup = [mayaId];
  for (const e of enrollments) {
    if (yesterdayGroup.length >= 11) break;
    const hasFour = progress.filter((p) => p.enrollment_id === e.id).length === 4;
    const registered = registrations.some((r) => r.learner_id === e.learner_id);
    if (e.course_id === 1 && hasFour && !registered && e.learner_id !== mayaId) yesterdayGroup.push(e.learner_id);
  }
  for (const learnerId of yesterdayGroup) {
    const regMs = yesterday.starts_at.getTime() - between(2, 5) * DAY;
    registrations.push({ session_id: yesterday.id, learner_id: learnerId, registered_at: at(regMs) });
    ev("session_registered", regMs, { learner_id: learnerId, course_id: 1, session_id: yesterday.id });
  }
  ev("certificate_page_viewed", nowMs - 10 * HOUR, { learner_id: mayaId, course_id: 1, props: { status_shown: "in_progress" } });
  ev("certificate_page_viewed", nowMs - 2 * HOUR, { learner_id: mayaId, course_id: 1, props: { status_shown: "in_progress" } });

  // Resume Basics: no live session, completes automatically when all modules are done.
  const resumeLearners = learnerIds.filter((_, i) => i % 3 === 1).slice(0, 70);
  resumeLearners.unshift(mayaId);
  for (const learnerId of resumeLearners) {
    const isMaya = learnerId === mayaId;
    const enrolledMs = isMaya ? nowMs - 8 * DAY : nowMs - between(5, 100) * DAY;
    const enr = { id: enrollments.length + 1, learner_id: learnerId, course_id: 2, enrolled_at: at(enrolledMs), completed_at: null, completed_by: null };
    enrollments.push(enr);
    ev("course_enrolled", enrolledMs, { learner_id: learnerId, course_id: 2 });
    const reach = isMaya ? 1 : rand() < 0.7 ? 3 : Math.floor(rand() * 3);
    let t = enrolledMs;
    let done = 0;
    for (let pos = 1; pos <= reach; pos++) {
      t += between(0.5, 4) * DAY;
      if (t > nowMs) break;
      progress.push({ enrollment_id: enr.id, module_id: moduleId(2, pos), completed_at: at(t) });
      ev("module_completed", t, { learner_id: learnerId, course_id: 2, module_position: pos });
      done = pos;
    }
    if (done === 3) {
      enr.completed_at = at(t);
      ev("course_completed", t, { learner_id: learnerId, course_id: 2 });
    }
  }

  // Facilitators rarely open the roster page (it's hard to find).
  for (let i = 0; i < 7; i++) {
    ev("roster_page_viewed", nowMs - between(1, 115) * DAY, { props: { facilitator_id: pick(facilitatorIds) } });
  }

  // ---------- write ----------
  await sql.begin(async (tx) => {
    await tx`insert into people ${tx(people, "id", "full_name", "email", "role")}`;
    await tx`insert into courses ${tx(courses, "id", "slug", "title", "description", "requires_live_session")}`;
    await tx`insert into modules ${tx(modules, "id", "course_id", "position", "title", "minutes")}`;
    await tx`insert into live_sessions ${tx(sessions, "id", "course_id", "facilitator_id", "title", "starts_at", "duration_minutes", "location", "capacity")}`;
    await tx`insert into enrollments ${tx(enrollments, "id", "learner_id", "course_id", "enrolled_at", "completed_at", "completed_by")}`;
    await tx`insert into module_progress ${tx(progress, "enrollment_id", "module_id", "completed_at")}`;
    await tx`insert into session_registrations ${tx(registrations, "session_id", "learner_id", "registered_at")}`;
    for (let i = 0; i < events.length; i += 1000) {
      const chunk = events.slice(i, i + 1000).map((e) => ({ ...e, props: tx.json(e.props) }));
      await tx`insert into analytics.events ${tx(chunk, "event_name", "learner_id", "course_id", "session_id", "module_position", "occurred_at", "recorded_at", "props")}`;
    }
    for (const table of ["people", "courses", "modules", "live_sessions", "enrollments", "session_registrations"]) {
      await tx.unsafe(`select setval(pg_get_serial_sequence('${table}', 'id'), (select max(id) from ${table}))`);
    }
  });

  return { people: people.length, enrollments: enrollments.length, sessions: sessions.length, registrations: registrations.length, events: events.length };
}
