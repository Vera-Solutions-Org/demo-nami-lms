import { z } from "zod";

// Shared input schemas for Server Actions (R4). Actions live in "use server" files, which may only export
// async functions, so shared schemas live here.

/** A database id: a positive whole number. */
export const Id = z.number().int().positive();

/** A course slug as made by `slugify` in lib/domain/course.ts. */
export const Slug = z.string().regex(/^[a-z0-9-]+$/).max(120);

/**
 * A learner's answers to an exam: which answer they picked for which question, by id. Only the shape and an
 * upper bound; whether they fit the exam and answer every question once is `scoreExam`'s job, which the submit runs.
 */
export const ExamAnswers = z.array(z.object({ questionId: Id, optionId: Id })).max(10);

/**
 * The shape of an exam the admin saves: questions with answers, each answer marked correct or not.
 * Only the shape and an upper bound on size; the counts and "exactly one correct" are `validateExam`'s
 * job (lib/domain/exam.ts), which the save runs, so its reasons reach the admin.
 */
export const ExamShape = z.object({
  questions: z
    .array(
      z.object({
        text: z.string().trim().max(2_000),
        options: z.array(z.object({ text: z.string().trim().max(2_000), correct: z.boolean() })).max(10),
      }),
    )
    .max(10),
});
