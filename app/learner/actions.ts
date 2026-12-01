"use server";

import { refresh } from "next/cache";
import { PERSONA_EMAIL } from "@/lib/personas";
import { personId } from "@/lib/data/people";
import { completeModule, createRegistration, getSessionForRegistration, markEnrollmentCompleted } from "@/lib/data/learner";
import { completesOnLastModule } from "@/lib/domain/course-status";
import { checkRegistration } from "@/lib/domain/registration";

// Server Actions are public POST endpoints: validate every input.

export async function completeModuleAction(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const position = Number(formData.get("position"));
  if (!/^[a-z0-9-]+$/.test(slug) || !Number.isInteger(position) || position < 1) return;

  const learnerId = await personId(PERSONA_EMAIL.learner, "learner");
  if (!learnerId) return;

  const result = await completeModule(learnerId, slug, position);
  if (!result) return;
  if (completesOnLastModule(result)) {
    await markEnrollmentCompleted(result.enrollmentId, learnerId, result.courseId);
  }
  refresh();
}

export async function registerForSessionAction(formData: FormData) {
  const sessionId = Number(formData.get("sessionId"));
  if (!Number.isInteger(sessionId) || sessionId < 1) return;

  const learnerId = await personId(PERSONA_EMAIL.learner, "learner");
  if (!learnerId) return;

  const session = await getSessionForRegistration(sessionId, learnerId);
  if (!session || !session.enrolled) return;

  const check = checkRegistration({ ...session, now: new Date() });
  if (!check.ok) return;

  await createRegistration(sessionId, learnerId, session.courseId);
  refresh();
}
