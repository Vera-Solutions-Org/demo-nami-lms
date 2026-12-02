"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { completeCourse, submitExam } from "@/lib/data/learning";
import { MAX_QUESTIONS, OPTION_COUNT } from "@/lib/domain/exam";
import { requirePersona } from "@/lib/session";
import { Id, Slug } from "@/lib/validation";

const ExamAnswers = z
  .array(z.object({ questionId: Id, answer: z.number().int().min(0).max(OPTION_COUNT - 1) }))
  .min(1)
  .max(MAX_QUESTIONS);

/** The learner submits the exam after the last page. The server scores it (R5). */
export async function submitExamAction(
  slug: string,
  answers: { questionId: number; answer: number }[],
): Promise<{ ok: false; message: string } | void> {
  const learner = await requirePersona("learner");
  const parsedSlug = Slug.safeParse(slug);
  if (!parsedSlug.success) return { ok: false, message: "That course doesn't exist." };
  const parsed = ExamAnswers.safeParse(answers);
  if (!parsed.success) return { ok: false, message: "Answer every question before submitting." };
  const result = await submitExam(parsedSlug.data, learner.id, parsed.data);
  if (!result.ok) return { ok: false, message: result.reason };
  redirect(`/learn/courses/${parsedSlug.data}/done`);
}

/** The learner clicks Complete on the final page. */
export async function completeCourseAction(slug: string): Promise<{ ok: false; message: string } | void> {
  const learner = await requirePersona("learner");
  const parsed = Slug.safeParse(slug);
  if (!parsed.success) return { ok: false, message: "That course doesn't exist." };
  const done = await completeCourse(parsed.data, learner.id);
  if (!done) return { ok: false, message: "This course is no longer available." };
  if (typeof done === "object") return { ok: false, message: done.refused };
  redirect(`/learn/courses/${parsed.data}/done`);
}
