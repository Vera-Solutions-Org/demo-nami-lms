"use server";

import { redirect } from "next/navigation";
import { completeCourse } from "@/lib/data/learning";
import { requirePersona } from "@/lib/session";
import { Slug } from "@/lib/validation";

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
