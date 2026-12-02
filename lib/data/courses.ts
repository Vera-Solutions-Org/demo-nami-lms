import "server-only";
import { connection } from "next/server";
import { sql } from "@/lib/db";
import { canGoLive, slugify, type CourseStatus, type RuleResult } from "@/lib/domain/course";
import { validateExam, type ExamInput } from "@/lib/domain/exam";
import { sanitizeRichText } from "@/lib/domain/rich-text";

// Admin-side reads and writes. Every write is one transaction.

export type AdminCourse = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  status: CourseStatus;
  updatedAt: Date;
  pageCount: number;
  completionCount: number;
};

export type PageSummary = { id: number; position: number; header: string; updatedAt: Date };
export type PageDetail = { id: number; courseId: number; position: number; header: string; bodyHtml: string };

export async function listCoursesForAdmin(): Promise<AdminCourse[]> {
  await connection();
  return sql<AdminCourse[]>`
    select c.id, c.slug, c.title, c.summary, c.status, c.updated_at as "updatedAt",
           (select count(*)::int from course_pages p where p.course_id = c.id) as "pageCount",
           (select count(*)::int from course_completions cc where cc.course_id = c.id) as "completionCount"
    from courses c
    order by case c.status when 'live' then 0 else 1 end, c.updated_at desc`;
}

/** One course for its edit page: also how many exam questions it has. */
export type AdminCourseDetail = AdminCourse & { questionCount: number };

export async function getCourseForAdmin(id: number): Promise<{ course: AdminCourseDetail; pages: PageSummary[] } | null> {
  await connection();
  const [course] = await sql<AdminCourseDetail[]>`
    select c.id, c.slug, c.title, c.summary, c.status, c.updated_at as "updatedAt",
           (select count(*)::int from course_pages p where p.course_id = c.id) as "pageCount",
           (select count(*)::int from course_completions cc where cc.course_id = c.id) as "completionCount",
           (select count(*)::int from exam_questions q where q.course_id = c.id) as "questionCount"
    from courses c where c.id = ${id}`;
  if (!course) return null;
  const pages = await sql<PageSummary[]>`
    select id, position, header, updated_at as "updatedAt"
    from course_pages where course_id = ${id} order by position`;
  return { course, pages };
}

export async function getPageForAdmin(courseId: number, pageId: number): Promise<PageDetail | null> {
  await connection();
  const [page] = await sql<PageDetail[]>`
    select id, course_id as "courseId", position, header, body_html as "bodyHtml"
    from course_pages where id = ${pageId} and course_id = ${courseId}`;
  return page ?? null;
}

/** Creates a Draft course and returns its id. Adds -2, -3… to the slug if the title is taken. */
export async function createCourse(input: { title: string; summary: string; createdBy: number }): Promise<number> {
  return sql.begin(async (tx) => {
    const base = slugify(input.title);
    const taken = new Set(
      (await tx<{ slug: string }[]>`select slug from courses where slug = ${base} or slug like ${base + "-%"}`).map((r) => r.slug),
    );
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    const [row] = await tx<{ id: number }[]>`
      insert into courses (slug, title, summary, created_by)
      values (${slug}, ${input.title}, ${input.summary}, ${input.createdBy})
      returning id`;
    return row.id;
  });
}

export async function updateCourseDetails(id: number, input: { title: string; summary: string }): Promise<void> {
  await sql`update courses set title = ${input.title}, summary = ${input.summary}, updated_at = now() where id = ${id}`;
}

/** Sets Draft or Live. Going Live checks the course rules first. */
export async function setCourseStatus(id: number, status: CourseStatus): Promise<RuleResult> {
  return sql.begin(async (tx) => {
    const [course] = await tx<{ pageCount: number; questionCount: number }[]>`
      select (select count(*)::int from course_pages p where p.course_id = c.id) as "pageCount",
             (select count(*)::int from exam_questions q where q.course_id = c.id) as "questionCount"
      from courses c where c.id = ${id} for update`;
    if (!course) return { ok: false, reason: "Course not found." } as const;
    if (status === "live") {
      const check = canGoLive(course);
      if (!check.ok) return check;
    }
    await tx`update courses set status = ${status}, updated_at = now() where id = ${id}`;
    return { ok: true } as const;
  });
}

export type AdminExamQuestion = {
  id: number;
  text: string;
  options: { id: number; text: string; correct: boolean }[];
};

/** Replaces a course's whole exam, after checking it with the exam rule (AC-1 to AC-3). */
export async function saveExam(courseId: number, input: ExamInput): Promise<RuleResult> {
  return sql.begin(async (tx) => {
    const [course] = await tx`select 1 from courses where id = ${courseId} for update`;
    if (!course) return { ok: false, reason: "Course not found." } as const;
    const check = validateExam(input);
    if (!check.ok) return check;

    await tx`delete from exam_questions where course_id = ${courseId}`;
    for (const [qi, question] of input.questions.entries()) {
      const [row] = await tx<{ id: number }[]>`
        insert into exam_questions (course_id, position, text)
        values (${courseId}, ${qi + 1}, ${question.text})
        returning id`;
      for (const [oi, option] of question.options.entries()) {
        await tx`
          insert into exam_options (question_id, position, text, is_correct)
          values (${row.id}, ${oi + 1}, ${option.text}, ${option.correct})`;
      }
    }
    await tx`update courses set updated_at = now() where id = ${courseId}`;
    return { ok: true } as const;
  });
}

/** Removes a course's exam. Refused on a Live course, which must keep one (R6). */
export async function deleteExam(courseId: number): Promise<RuleResult> {
  return sql.begin(async (tx) => {
    const [course] = await tx<{ status: CourseStatus; pageCount: number }[]>`
      select c.status, (select count(*)::int from course_pages p where p.course_id = c.id) as "pageCount"
      from courses c where c.id = ${courseId} for update`;
    if (!course) return { ok: false, reason: "Course not found." } as const;
    if (course.status === "live") {
      // The course as it would be after the remove: no exam questions.
      const check = canGoLive({ pageCount: course.pageCount, questionCount: 0 });
      if (!check.ok) return check;
    }
    await tx`delete from exam_questions where course_id = ${courseId}`;
    await tx`update courses set updated_at = now() where id = ${courseId}`;
    return { ok: true } as const;
  });
}

/** A course's exam for the admin, in the order it was written, with the correct answers marked. */
export async function getExamForAdmin(courseId: number): Promise<AdminExamQuestion[]> {
  await connection();
  const rows = await sql<{ questionId: number; questionText: string; optionId: number; optionText: string; correct: boolean }[]>`
    select q.id as "questionId", q.text as "questionText", o.id as "optionId", o.text as "optionText", o.is_correct as correct
    from exam_questions q join exam_options o on o.question_id = q.id
    where q.course_id = ${courseId}
    order by q.position, o.position`;
  const questions: AdminExamQuestion[] = [];
  for (const row of rows) {
    let question = questions.at(-1);
    if (question?.id !== row.questionId) {
      question = { id: row.questionId, text: row.questionText, options: [] };
      questions.push(question);
    }
    question.options.push({ id: row.optionId, text: row.optionText, correct: row.correct });
  }
  return questions;
}

export async function addPage(courseId: number, input: { header: string; bodyHtml: string }): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`select 1 from courses where id = ${courseId} for update`;
    await tx`
      insert into course_pages (course_id, position, header, body_html)
      values (${courseId},
              (select coalesce(max(position), 0) + 1 from course_pages where course_id = ${courseId}),
              ${input.header}, ${sanitizeRichText(input.bodyHtml)})`;
    await tx`update courses set updated_at = now() where id = ${courseId}`;
  });
}

export async function updatePage(courseId: number, pageId: number, input: { header: string; bodyHtml: string }): Promise<boolean> {
  return sql.begin(async (tx) => {
    const rows = await tx`
      update course_pages set header = ${input.header}, body_html = ${sanitizeRichText(input.bodyHtml)}, updated_at = now()
      where id = ${pageId} and course_id = ${courseId}`;
    await tx`update courses set updated_at = now() where id = ${courseId}`;
    return rows.count === 1;
  });
}

/** Deletes a page and renumbers the rest 1..N, so there are no gaps. */
export async function deletePage(courseId: number, pageId: number): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`delete from course_pages where id = ${pageId} and course_id = ${courseId}`;
    await tx`
      update course_pages p set position = r.n
      from (select id, row_number() over (order by position)::int as n from course_pages where course_id = ${courseId}) r
      where p.id = r.id and p.position <> r.n`;
    await tx`update courses set updated_at = now() where id = ${courseId}`;
  });
}

/** Swaps a page with its neighbour. The unique position check is deferred, so the swap is safe. */
export async function movePage(courseId: number, pageId: number, direction: "up" | "down"): Promise<void> {
  await sql.begin(async (tx) => {
    const [page] = await tx<{ position: number }[]>`
      select position from course_pages where id = ${pageId} and course_id = ${courseId} for update`;
    if (!page) return;
    const target = direction === "up" ? page.position - 1 : page.position + 1;
    const [other] = await tx<{ id: number }[]>`
      select id from course_pages where course_id = ${courseId} and position = ${target} for update`;
    if (!other) return;
    await tx`update course_pages set position = ${target} where id = ${pageId}`;
    await tx`update course_pages set position = ${page.position} where id = ${other.id}`;
    await tx`update courses set updated_at = now() where id = ${courseId}`;
  });
}
