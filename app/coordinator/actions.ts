"use server";

import { refresh } from "next/cache";
import { PERSONA_EMAIL } from "@/lib/personas";
import { personId } from "@/lib/data/people";
import { recordCompletion } from "@/lib/data/coordinator";

export async function recordCompletionAction(formData: FormData) {
  const enrollmentId = Number(formData.get("enrollmentId"));
  if (!Number.isInteger(enrollmentId) || enrollmentId < 1) return;

  const coordinatorId = await personId(PERSONA_EMAIL.coordinator, "coordinator");
  if (!coordinatorId) return;

  await recordCompletion(enrollmentId, coordinatorId);
  refresh();
}
