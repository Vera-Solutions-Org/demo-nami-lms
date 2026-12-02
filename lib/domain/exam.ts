// Exam rules. Pure functions, no database, so they're quick to test.
import type { RuleResult } from "./course";

export const MIN_QUESTIONS = 1;
export const MAX_QUESTIONS = 5;
export const OPTIONS_PER_QUESTION = 4;
export const MAX_TEXT_LENGTH = 500;

export type OptionInput = { text: string; correct: boolean };
export type QuestionInput = { text: string; options: OptionInput[] };
export type ExamInput = { questions: QuestionInput[] };

/** Text problem for a question or answer, or null if it's fine. Blank means only spaces. */
function textProblem(text: string, label: string): string | null {
  if (text.trim() === "") return `${label} needs text.`;
  if (text.length > MAX_TEXT_LENGTH) return `${label} is over ${MAX_TEXT_LENGTH} characters.`;
  return null;
}

/**
 * An exam has one to five questions, each with four answers and exactly one marked correct (AC-2, AC-3).
 * Questions and answers are plain text, not blank, at most 500 characters, and one question's
 * answers differ from each other ignoring case and spaces at either end.
 */
export function validateExam(exam: ExamInput): RuleResult {
  const { questions } = exam;
  if (questions.length < MIN_QUESTIONS) return { ok: false, reason: "Add at least one question to the exam." };
  if (questions.length > MAX_QUESTIONS) return { ok: false, reason: `An exam has at most ${MAX_QUESTIONS} questions.` };

  for (const [qi, question] of questions.entries()) {
    const label = `Question ${qi + 1}`;
    const questionProblem = textProblem(question.text, label);
    if (questionProblem) return { ok: false, reason: questionProblem };

    if (question.options.length !== OPTIONS_PER_QUESTION) {
      return { ok: false, reason: `${label} needs exactly ${OPTIONS_PER_QUESTION} answers.` };
    }
    for (const [oi, option] of question.options.entries()) {
      const optionProblem = textProblem(option.text, `${label}, answer ${oi + 1}`);
      if (optionProblem) return { ok: false, reason: optionProblem };
    }
    if (question.options.filter((o) => o.correct).length !== 1) {
      return { ok: false, reason: `${label} needs exactly one correct answer.` };
    }
    const distinct = new Set(question.options.map((o) => o.text.trim().toLowerCase()));
    if (distinct.size !== question.options.length) {
      return { ok: false, reason: `${label} has two answers with the same text.` };
    }
  }
  return { ok: true };
}
