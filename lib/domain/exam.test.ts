import { describe, expect, it } from "vitest";
import { validateExam, type UncheckedExamQuestion } from "./exam";

function question(overrides: Partial<UncheckedExamQuestion> = {}): UncheckedExamQuestion {
  return {
    prompt: "Who do you call first if a volunteer is hurt?",
    options: ["The site lead", "A friend", "Nobody", "The newsletter editor"],
    correctOption: 0,
    ...overrides,
  };
}

function exam(count: number): UncheckedExamQuestion[] {
  return Array.from({ length: count }, () => question());
}

describe("validateExam", () => {
  it("AC-2 · refuses an exam with no questions", () => {
    expect(validateExam([])).toEqual({ ok: false, reason: "An exam needs at least one question." });
  });

  it("AC-2 · accepts one to five questions", () => {
    expect(validateExam(exam(1))).toEqual({ ok: true });
    expect(validateExam(exam(5))).toEqual({ ok: true });
  });

  it("AC-2 · refuses more than five questions", () => {
    expect(validateExam(exam(6))).toEqual({ ok: false, reason: "An exam can have at most 5 questions." });
  });

  it("AC-3 · refuses a question without exactly four options", () => {
    const reason = "Question 1 needs exactly 4 options.";
    expect(validateExam([question({ options: ["A", "B", "C"] })])).toEqual({ ok: false, reason });
    expect(validateExam([question({ options: ["A", "B", "C", "D", "E"] })])).toEqual({ ok: false, reason });
  });

  it("AC-3 · refuses a correct-option number outside the four", () => {
    const reason = "Question 2 needs one of its 4 options marked correct.";
    for (const correctOption of [-1, 4, 1.5]) {
      expect(validateExam([question(), question({ correctOption })])).toEqual({ ok: false, reason });
    }
  });

  it("AC-3 · refuses an empty option", () => {
    expect(validateExam([question({ options: ["A", "  ", "C", "D"] })])).toEqual({
      ok: false,
      reason: "Question 1 has an empty option.",
    });
  });

  it("refuses an empty question", () => {
    expect(validateExam([question({ prompt: " " })])).toEqual({ ok: false, reason: "Question 1 is empty." });
  });

  it("refuses a question over 300 characters and allows exactly 300", () => {
    expect(validateExam([question({ prompt: "q".repeat(300) })])).toEqual({ ok: true });
    expect(validateExam([question({ prompt: "q".repeat(301) })])).toEqual({
      ok: false,
      reason: "Question 1 is over 300 characters.",
    });
  });

  it("refuses an option over 200 characters and allows exactly 200", () => {
    expect(validateExam([question({ options: ["o".repeat(200), "B", "C", "D"] })])).toEqual({ ok: true });
    expect(validateExam([question({ options: ["o".repeat(201), "B", "C", "D"] })])).toEqual({
      ok: false,
      reason: "Question 1 has an option over 200 characters.",
    });
  });

  it("allows two identical options", () => {
    expect(validateExam([question({ options: ["Yes", "Yes", "No", "Maybe"] })])).toEqual({ ok: true });
  });
});
