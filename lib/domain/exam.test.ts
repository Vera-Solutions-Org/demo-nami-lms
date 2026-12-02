import { describe, expect, it } from "vitest";
import { validateExam, type ExamInput, type QuestionInput } from "./exam";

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
