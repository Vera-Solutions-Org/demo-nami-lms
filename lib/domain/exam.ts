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

/** A stored question as scoring needs it: its id and its answers' ids, with the correct one marked. */
export type ScoringQuestion = { id: number; options: { id: number; correct: boolean }[] };
/** One of the learner's answers: which answer they picked for which question. */
export type Answer = { questionId: number; optionId: number };
export type ScoreResult = { ok: true; correct: number; total: number } | { ok: false; reason: string };

export const EXAM_CHANGED = "This exam has changed. Reload to see the new version.";

/**
 * Checks a learner's answers against the exam and counts how many are right out of how many (AC-7).
 * Every question weighs the same. Refused: an answer to a question that isn't in the exam, or with an
 * answer that isn't one of that question's own (the exam changed under the learner); two answers to one
 * question; a question left unanswered (Q6 A). An exam with no questions is refused too: the admin removed
 * it under the learner, and a percentage is never worked out of zero.
 */
export function scoreExam(questions: ScoringQuestion[], answers: Answer[]): ScoreResult {
  if (questions.length === 0) return { ok: false, reason: EXAM_CHANGED };
  const byId = new Map(questions.map((q) => [q.id, q]));
  for (const answer of answers) {
    const question = byId.get(answer.questionId);
    if (!question || !question.options.some((o) => o.id === answer.optionId)) {
      return { ok: false, reason: EXAM_CHANGED };
    }
  }

  const answered = new Set(answers.map((a) => a.questionId));
  if (answered.size !== answers.length) return { ok: false, reason: "Pick one answer per question." };
  if (answered.size !== questions.length) return { ok: false, reason: "Answer every question before submitting." };

  const correct = answers.filter((a) =>
    byId.get(a.questionId)!.options.some((o) => o.id === a.optionId && o.correct),
  ).length;
  return { ok: true, correct, total: questions.length };
}

/** Right out of total as a percentage, rounded to the nearest whole number: 1 of 3 is 33, 2 of 3 is 67 (Q5 A). */
export function scorePercent(correct: number, total: number): number {
  return Math.round((correct / total) * 100);
}
