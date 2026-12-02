import "server-only";
import { connection } from "next/server";
import { sql } from "@/lib/db";
import type { RuleResult } from "@/lib/domain/course";
import { OPTION_COUNT, scoreExam } from "@/lib/domain/exam";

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

export type ExamAnswer = { questionId: number; answer: number };

/**
 * Scores a learner's answers against the stored correct options and records the completion with the score, once.
 * A second submit is ignored and the first score stands (R9). Refuses a course that isn't Live or has no exam,
 * answers that miss a question or pick outside the four, and question ids that aren't the course's current ones.
 */
export async function submitExam(slug: string, learnerId: number, answers: readonly ExamAnswer[]): Promise<RuleResult> {
  return sql.begin(async (tx) => {
    // Lock the Live course, so its status and exam can't change between this check and the insert (R2, R5, R7).
    const [course] = await tx<{ id: number }[]>`select id from courses where slug = ${slug} and status = 'live' for update`;
    if (!course) return { ok: false, reason: "This course is no longer available." } as const;
    const questions = await tx<{ id: number; correctOption: number }[]>`
      select id, correct_option as "correctOption" from exam_questions where course_id = ${course.id} order by position`;
    if (questions.length === 0) return { ok: false, reason: "This course has no exam." } as const;

    const current = new Set(questions.map((q) => q.id));
    if (answers.some((a) => !current.has(a.questionId))) {
      return { ok: false, reason: "This course's exam was just updated. Reload the page to see it." } as const;
    }
    const byQuestion = new Map(answers.map((a) => [a.questionId, a.answer]));
    if (answers.length !== questions.length || byQuestion.size !== questions.length) {
      return { ok: false, reason: "Answer every question before submitting." } as const;
    }
    if (answers.some((a) => !Number.isInteger(a.answer) || a.answer < 0 || a.answer >= OPTION_COUNT)) {
      return { ok: false, reason: "Pick one of the four options for each question." } as const;
    }

    // The score comes from the stored correct options, never from the browser (R5).
    const { correct, total } = scoreExam(
      questions.map((q) => q.correctOption),
      questions.map((q) => byQuestion.get(q.id)!),
    );
    await tx`
      insert into course_completions (course_id, learner_id, exam_correct, exam_total)
      values (${course.id}, ${learnerId}, ${correct}, ${total})
      on conflict (course_id, learner_id) do nothing`;
    return { ok: true } as const;
  });
}

/**
 * Records that the learner finished a Live course with the Complete button. Safe to call twice: the first
 * completion stays. Returns false if the course isn't Live (or doesn't exist), and a refusal if the course has an
 * exam, so a learner can't skip the exam by calling the old action (R5).
 */
export async function completeCourse(slug: string, learnerId: number): Promise<boolean | { refused: string }> {
  return sql.begin(async (tx) => {
    // Lock the course row, so it can't be set back to Draft, or get an exam, between this check and the insert (R2).
    const [course] = await tx<{ id: number }[]>`select id from courses where slug = ${slug} and status = 'live' for update`;
    if (!course) return false;
    const [{ count }] = await tx<{ count: number }[]>`
      select count(*)::int as count from exam_questions where course_id = ${course.id}`;
    if (count > 0) return { refused: "This course now ends with an exam. Reload the page to take it." };
    await tx`
      insert into course_completions (course_id, learner_id) values (${course.id}, ${learnerId})
      on conflict (course_id, learner_id) do nothing`;
    return true;
  });
}
