"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { completeCourse, submitExam } from "@/lib/data/learning";
import { requirePersona } from "@/lib/session";
import { ExamAnswers, Slug } from "@/lib/validation";

/** The learner clicks Complete on the final page. */
export async function completeCourseAction(slug: string): Promise<{ ok: false; message: string } | void> {
  const learner = await requirePersona("learner");
  const parsed = Slug.safeParse(slug);
  if (!parsed.success) return { ok: false, message: "That course doesn't exist." };
  const done = await completeCourse(parsed.data, learner.id);
  if (!done) return { ok: false, message: "This course is no longer available." };
  if (done !== true) return { ok: false, message: done.reason };
  redirect(`/learn/courses/${parsed.data}/done`);
}

const SubmitExamInput = z.object({ slug: Slug, answers: ExamAnswers });

/** The learner submits the exam at the end of a course. The server scores it (R5). */
export async function submitExamAction(
  slug: string,
  answers: { questionId: number; optionId: number }[],
): Promise<{ ok: false; message: string } | void> {
  const learner = await requirePersona("learner");
  const parsed = SubmitExamInput.safeParse({ slug, answers });
  if (!parsed.success) return { ok: false, message: "Those answers couldn't be read. Reload and try again." };
  const result = await submitExam(parsed.data.slug, learner.id, parsed.data.answers);
  if (!result) return { ok: false, message: "This course is no longer available." };
  if (!result.ok) return { ok: false, message: result.reason };
  redirect(`/learn/courses/${parsed.data.slug}/done`);
}
