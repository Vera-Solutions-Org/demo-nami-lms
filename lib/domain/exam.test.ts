import { describe, expect, it } from "vitest";
import {
  scoreExam,
  scorePercent,
  validateExam,
  type Answer,
  type ExamInput,
  type QuestionInput,
  type ScoringQuestion,
} from "./exam";

function question(n: number, overrides: Partial<QuestionInput> = {}): QuestionInput {
  return {
    text: `Question ${n}?`,
    options: [
      { text: "Alpha", correct: true },
      { text: "Bravo", correct: false },
      { text: "Charlie", correct: false },
      { text: "Delta", correct: false },
    ],
    ...overrides,
  };
}

function exam(count: number): ExamInput {
  return { questions: Array.from({ length: count }, (_, i) => question(i + 1)) };
}

describe("validateExam", () => {
  it("AC-2 · accepts one question and five questions", () => {
    expect(validateExam(exam(1))).toEqual({ ok: true });
    expect(validateExam(exam(5))).toEqual({ ok: true });
  });

  it("AC-2 · refuses an exam with no questions", () => {
    expect(validateExam(exam(0))).toEqual({ ok: false, reason: "Add at least one question to the exam." });
  });

  it("AC-2 · refuses an exam with six questions", () => {
    expect(validateExam(exam(6))).toEqual({ ok: false, reason: "An exam has at most 5 questions." });
  });

  it("AC-3 · refuses a question with three or five answers", () => {
    const three = question(1);
    three.options = three.options.slice(0, 3);
    expect(validateExam({ questions: [three] })).toEqual({ ok: false, reason: "Question 1 needs exactly 4 answers." });

    const five = question(1);
    five.options = [...five.options, { text: "Echo", correct: false }];
    expect(validateExam({ questions: [question(1), five] })).toEqual({
      ok: false,
      reason: "Question 2 needs exactly 4 answers.",
    });
  });

  it("AC-3 · refuses a question with no correct answer or two correct answers", () => {
    const none = question(1);
    none.options = none.options.map((o) => ({ ...o, correct: false }));
    expect(validateExam({ questions: [none] })).toEqual({
      ok: false,
      reason: "Question 1 needs exactly one correct answer.",
    });

    const two = question(1);
    two.options = two.options.map((o, i) => ({ ...o, correct: i < 2 }));
    expect(validateExam({ questions: [two] })).toEqual({
      ok: false,
      reason: "Question 1 needs exactly one correct answer.",
    });
  });

  it("refuses a blank question or a blank answer", () => {
    expect(validateExam({ questions: [question(1, { text: "   " })] })).toEqual({
      ok: false,
      reason: "Question 1 needs text.",
    });

    const blankAnswer = question(1);
    blankAnswer.options[2] = { text: "  ", correct: false };
    expect(validateExam({ questions: [blankAnswer] })).toEqual({
      ok: false,
      reason: "Question 1, answer 3 needs text.",
    });
  });

  it("accepts 500 characters and refuses 501, for a question or an answer", () => {
    expect(validateExam({ questions: [question(1, { text: "a".repeat(500) })] })).toEqual({ ok: true });
    expect(validateExam({ questions: [question(1, { text: "a".repeat(501) })] })).toEqual({
      ok: false,
      reason: "Question 1 is over 500 characters.",
    });

    const longAnswer = question(1);
    longAnswer.options[1] = { text: "b".repeat(501), correct: false };
    expect(validateExam({ questions: [longAnswer] })).toEqual({
      ok: false,
      reason: "Question 1, answer 2 is over 500 characters.",
    });
  });

  it("refuses two answers to one question with the same text, ignoring case and outer spaces", () => {
    const dup = question(1);
    dup.options[0] = { text: "Yes", correct: true };
    dup.options[3] = { text: " yes ", correct: false };
    expect(validateExam({ questions: [dup] })).toEqual({
      ok: false,
      reason: "Question 1 has two answers with the same text.",
    });
  });
});

/** Question n has id n*10 and answers n*10+1 … n*10+4; the first is correct. */
function stored(count: number): ScoringQuestion[] {
  return Array.from({ length: count }, (_, i) => {
    const id = (i + 1) * 10;
    return { id, options: [1, 2, 3, 4].map((k) => ({ id: id + k, correct: k === 1 })) };
  });
}

/** Answers the first `right` questions correctly and the rest with a wrong answer. */
function answers(questions: ScoringQuestion[], right: number): Answer[] {
  return questions.map((q, i) => ({ questionId: q.id, optionId: q.id + (i < right ? 1 : 2) }));
}

/** Scores the answers, then turns the score into a percentage, as the submit will. */
function percentFor(count: number, right: number): number {
  const questions = stored(count);
  const result = scoreExam(questions, answers(questions, right));
  if (!result.ok) throw new Error(result.reason);
  return scorePercent(result.correct, result.total);
}

describe("scoreExam and scorePercent", () => {
  it("AC-7 · counts right answers out of the number of questions", () => {
    const questions = stored(3);
    expect(scoreExam(questions, answers(questions, 2))).toEqual({ ok: true, correct: 2, total: 3 });
  });

  it("AC-7 · scores 0 of 1 as 0%, 1 of 3 as 33%, 2 of 3 as 67% and 5 of 5 as 100%", () => {
    expect(percentFor(1, 0)).toBe(0);
    expect(percentFor(3, 1)).toBe(33);
    expect(percentFor(3, 2)).toBe(67);
    expect(percentFor(5, 5)).toBe(100);
  });

  it("AC-6 · refuses answers that leave a question unanswered", () => {
    const questions = stored(2);
    expect(scoreExam(questions, answers(questions, 2).slice(0, 1))).toEqual({
      ok: false,
      reason: "Answer every question before submitting.",
    });
  });

  it("AC-6 · refuses two answers to one question", () => {
    const questions = stored(2);
    const twice = [...answers(questions, 2), { questionId: 10, optionId: 12 }];
    expect(scoreExam(questions, twice)).toEqual({ ok: false, reason: "Pick one answer per question." });
  });

  it("refuses an answer that isn't one of that question's own answers", () => {
    const questions = stored(2);
    // Question 10 answered with question 20's answer.
    expect(scoreExam(questions, [{ questionId: 10, optionId: 21 }, { questionId: 20, optionId: 22 }])).toEqual({
      ok: false,
      reason: "This exam has changed. Reload to see the new version.",
    });
    // A question that isn't in the exam (it was replaced by a save).
    expect(scoreExam(questions, [...answers(questions, 2), { questionId: 99, optionId: 991 }])).toEqual({
      ok: false,
      reason: "This exam has changed. Reload to see the new version.",
    });
  });

  it("AC-7 · refuses an exam with no questions, so a percentage is never worked out of zero", () => {
    expect(scoreExam([], [])).toEqual({
      ok: false,
      reason: "This exam has changed. Reload to see the new version.",
    });
  });
});
