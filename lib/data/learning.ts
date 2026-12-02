import "server-only";
import { connection } from "next/server";
import { sql } from "@/lib/db";

// Learner-side reads and writes. Learners only ever see Live courses.
// Progress through the pages is never stored: only a completion, when the learner finishes.

export type CatalogueCourse = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  pageCount: number;
  completedAt: Date | null;
};

export type LearnerPage = { position: number; header: string; bodyHtml: string };

/** An exam question as a learner may see it: ids and text only, never which answer is correct (R8). */
export type LearnerQuestion = { id: number; text: string; options: { id: number; text: string }[] };

export type LearnerCourse = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  completedAt: Date | null;
  /** The learner's score; both null when they haven't completed, or completed before the exam (Q2 A). */
  correctCount: number | null;
  questionCount: number | null;
  pages: LearnerPage[];
  /** In the order the admin wrote it; empty when the course has no exam. */
  exam: LearnerQuestion[];
};

export async function listLiveCourses(learnerId: number): Promise<CatalogueCourse[]> {
  await connection();
  return sql<CatalogueCourse[]>`
    select c.id, c.slug, c.title, c.summary,
           (select count(*)::int from course_pages p where p.course_id = c.id) as "pageCount",
           cc.completed_at as "completedAt"
    from courses c
    left join course_completions cc on cc.course_id = c.id and cc.learner_id = ${learnerId}
    where c.status = 'live'
    order by c.created_at`;
}

/**
 * A Live course with all its pages, its exam and the learner's score, or null if it doesn't exist or isn't Live.
 * The exam carries ids and text only: `is_correct` is never selected, so it can't reach a browser (R8).
 */
export async function getLiveCourse(slug: string, learnerId: number): Promise<LearnerCourse | null> {
  await connection();
  const [course] = await sql<Omit<LearnerCourse, "pages" | "exam">[]>`
    select c.id, c.slug, c.title, c.summary, cc.completed_at as "completedAt",
           cc.correct_count as "correctCount", cc.question_count as "questionCount"
    from courses c
    left join course_completions cc on cc.course_id = c.id and cc.learner_id = ${learnerId}
    where c.slug = ${slug} and c.status = 'live'`;
  if (!course) return null;
  const pages = await sql<LearnerPage[]>`
    select position, header, body_html as "bodyHtml"
    from course_pages where course_id = ${course.id} order by position`;
  const questions = await sql<{ id: number; text: string }[]>`
    select id, text from exam_questions where course_id = ${course.id} order by position`;
  const options = await sql<{ id: number; questionId: number; text: string }[]>`
    select o.id, o.question_id as "questionId", o.text
    from exam_options o join exam_questions q on q.id = o.question_id
    where q.course_id = ${course.id}
    order by q.position, o.position`;
  const exam = questions.map((q) => ({
    id: q.id,
    text: q.text,
    options: options.filter((o) => o.questionId === q.id).map((o) => ({ id: o.id, text: o.text })),
  }));
  return { ...course, pages, exam };
}

/**
 * Records that the learner finished a Live course. Safe to call twice: the first completion stays.
 * Returns false if the course isn't Live (or doesn't exist), and a reason if the course has an exam:
 * a course with an exam is completed only by submitting it (R5). Courses without one complete as before (Q1 A).
 */
export async function completeCourse(
  slug: string,
  learnerId: number,
): Promise<boolean | { ok: false; reason: string }> {
  return sql.begin(async (tx) => {
    // Lock the course row, so it can't be set back to Draft or given an exam between these checks and the insert (R2).
    const [course] = await tx<{ id: number }[]>`select id from courses where slug = ${slug} and status = 'live' for update`;
    if (!course) return false;
    const [{ questionCount }] = await tx<{ questionCount: number }[]>`
      select count(*)::int as "questionCount" from exam_questions where course_id = ${course.id}`;
    if (questionCount > 0) return { ok: false, reason: "This course now ends with an exam. Reload to take it." };
    await tx`
      insert into course_completions (course_id, learner_id) values (${course.id}, ${learnerId})
      on conflict (course_id, learner_id) do nothing`;
    return true;
  });
}
