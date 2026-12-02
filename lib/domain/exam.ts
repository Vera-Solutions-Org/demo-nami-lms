// Exam rules. Pure functions, no database, so they're quick to test.

import type { RuleResult } from "./course";

export const MAX_QUESTIONS = 5;
export const OPTION_COUNT = 4;
export const MAX_PROMPT_LENGTH = 300;
export const MAX_OPTION_LENGTH = 200;

/** One question as an admin writes it: four options and the number (0–3) of the correct one. */
export type ExamQuestionInput = {
  prompt: string;
  options: [string, string, string, string];
  correctOption: 0 | 1 | 2 | 3;
};

/** A question before it's been checked: any number of options, any correct number. */
export type UncheckedExamQuestion = {
  prompt: string;
  options: readonly string[];
  correctOption: number;
};

/** An exam has one to five questions, each with a question, four filled-in options and one correct (AC-2, AC-3). */
export function validateExam(questions: readonly UncheckedExamQuestion[]): RuleResult {
  if (questions.length < 1) return { ok: false, reason: "An exam needs at least one question." };
  if (questions.length > MAX_QUESTIONS) {
    return { ok: false, reason: `An exam can have at most ${MAX_QUESTIONS} questions.` };
  }
  for (const [i, q] of questions.entries()) {
    const n = i + 1;
    if (q.prompt.trim() === "") return { ok: false, reason: `Question ${n} is empty.` };
    if (q.prompt.length > MAX_PROMPT_LENGTH) {
      return { ok: false, reason: `Question ${n} is over ${MAX_PROMPT_LENGTH} characters.` };
    }
    if (q.options.length !== OPTION_COUNT) {
      return { ok: false, reason: `Question ${n} needs exactly ${OPTION_COUNT} options.` };
    }
    if (q.options.some((o) => o.trim() === "")) return { ok: false, reason: `Question ${n} has an empty option.` };
    if (q.options.some((o) => o.length > MAX_OPTION_LENGTH)) {
      return { ok: false, reason: `Question ${n} has an option over ${MAX_OPTION_LENGTH} characters.` };
    }
    if (!Number.isInteger(q.correctOption) || q.correctOption < 0 || q.correctOption >= OPTION_COUNT) {
      return { ok: false, reason: `Question ${n} needs one of its ${OPTION_COUNT} options marked correct.` };
    }
  }
  return { ok: true };
}
