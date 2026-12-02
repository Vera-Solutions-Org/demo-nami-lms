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

/** An exam question as a learner may see it: never the correct option (R8). */
export type LearnerExamQuestion = { id: number; position: number; prompt: string; options: string[] };

export type LearnerCourse = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  completedAt: Date | null;
  pages: LearnerPage[];
  /** Empty when the course has no exam. */
  exam: LearnerExamQuestion[];
  /** Questions right and asked from the learner's completion; null when not completed, or completed with the Complete button. */
  examCorrect: number | null;
  examTotal: number | null;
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

/** A Live course with all its pages, or null if it doesn't exist or isn't Live. */
export async function getLiveCourse(slug: string, learnerId: number): Promise<LearnerCourse | null> {
  await connection();
  const [course] = await sql<Omit<LearnerCourse, "pages" | "exam">[]>`
    select c.id, c.slug, c.title, c.summary, cc.completed_at as "completedAt",
           cc.exam_correct as "examCorrect", cc.exam_total as "examTotal"
    from courses c
    left join course_completions cc on cc.course_id = c.id and cc.learner_id = ${learnerId}
    where c.slug = ${slug} and c.status = 'live'`;
  if (!course) return null;
  const pages = await sql<LearnerPage[]>`
    select position, header, body_html as "bodyHtml"
    from course_pages where course_id = ${course.id} order by position`;
  // The correct option is never selected here, so it can't reach the learner's browser (R8).
  const exam = await sql<LearnerExamQuestion[]>`
    select id, position, prompt, options
    from exam_questions where course_id = ${course.id} order by position`;
  return { ...course, pages, exam };
}

/**
 * Records that the learner finished a Live course. Safe to call twice: the first completion stays.
 * Returns false if the course isn't Live (or doesn't exist).
 */
export async function completeCourse(slug: string, learnerId: number): Promise<boolean> {
  return sql.begin(async (tx) => {
    // Lock the course row, so it can't be set back to Draft between this check and the insert (R2).
    const [course] = await tx<{ id: number }[]>`select id from courses where slug = ${slug} and status = 'live' for update`;
    if (!course) return false;
    await tx`
      insert into course_completions (course_id, learner_id) values (${course.id}, ${learnerId})
      on conflict (course_id, learner_id) do nothing`;
    return true;
  });
}
