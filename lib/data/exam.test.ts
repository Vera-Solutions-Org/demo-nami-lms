import { describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import type { ExamInput, QuestionInput } from "@/lib/domain/exam";
import { addPage, createCourse, deleteExam, getCourseForAdmin, getExamForAdmin, saveExam, setCourseStatus } from "./courses";
import { completeCourse, getLiveCourse } from "./learning";

// Data tests for a course's exam, against a fresh, empty database: each test makes its own people
// and courses (T4). Helpers copied from learning.test.ts.

let n = 0;
async function person(role: "admin" | "learner") {
  n++;
  const [row] = await sql<{ id: number }[]>`
    insert into people (full_name, email, role)
    values (${`Exam test ${role} ${n}`}, ${`exam-test-${role}-${n}-${Date.now()}@example.org`}, ${role})
    returning id`;
  return row.id;
}

async function draftCourse(title: string) {
  const admin = await person("admin");
  return createCourse({ title, summary: "", createdBy: admin });
}

/** A valid question: four answers, the one at `correctAt` (0-based) marked correct. */
function question(text: string, answers: [string, string, string, string], correctAt: number): QuestionInput {
  return { text, options: answers.map((a, i) => ({ text: a, correct: i === correctAt })) };
}

async function storedQuestionCount(courseId: number) {
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*)::int as count from exam_questions where course_id = ${courseId}`;
  return count;
}

describe("saveExam and getExamForAdmin", () => {
  it("AC-1 · a saved two-question exam reads back in order, with the right answers marked and a question count of 2", async () => {
    const id = await draftCourse("Exam reads back");
    const exam: ExamInput = {
      questions: [
        question("Who signs off a volunteer's first shift?", ["The shift lead", "Anyone", "Nobody", "The volunteer"], 0),
        question("Where is the first-aid kit?", ["Car park", "Kitchen", "Front desk", "Store room"], 2),
      ],
    };

    expect(await saveExam(id, exam)).toEqual({ ok: true });

    const stored = await getExamForAdmin(id);
    expect(stored.map((q) => q.text)).toEqual(exam.questions.map((q) => q.text));
    expect(stored.map((q) => q.options.map((o) => ({ text: o.text, correct: o.correct })))).toEqual(
      exam.questions.map((q) => q.options),
    );
    expect((await getCourseForAdmin(id))?.course.questionCount).toBe(2);
  });

  it("AC-1 · saving again replaces the course's exam", async () => {
    const id = await draftCourse("Exam replaced");
    await saveExam(id, {
      questions: [
        question("Old question one?", ["A", "B", "C", "D"], 0),
        question("Old question two?", ["E", "F", "G", "H"], 1),
      ],
    });

    const replacement: ExamInput = { questions: [question("New question?", ["W", "X", "Y", "Z"], 3)] };
    expect(await saveExam(id, replacement)).toEqual({ ok: true });

    const stored = await getExamForAdmin(id);
    expect(stored.map((q) => q.text)).toEqual(["New question?"]);
    expect(stored[0].options.map((o) => ({ text: o.text, correct: o.correct }))).toEqual(replacement.questions[0].options);
    expect((await getCourseForAdmin(id))?.course.questionCount).toBe(1);
  });

  it("AC-2 · refuses an exam with no questions or six questions, and stores nothing", async () => {
    const id = await draftCourse("Exam wrong size");
    const six = Array.from({ length: 6 }, (_, i) => question(`Question ${i + 1}?`, ["A", "B", "C", "D"], 0));

    expect(await saveExam(id, { questions: [] })).toEqual({ ok: false, reason: "Add at least one question to the exam." });
    expect(await saveExam(id, { questions: six })).toEqual({ ok: false, reason: "An exam has at most 5 questions." });
    expect(await storedQuestionCount(id)).toBe(0);
  });

  it("AC-3 · refuses a question with three answers or two correct answers, and stores nothing", async () => {
    const id = await draftCourse("Exam wrong answers");
    const threeAnswers: QuestionInput = {
      text: "Three answers?",
      options: [
        { text: "A", correct: true },
        { text: "B", correct: false },
        { text: "C", correct: false },
      ],
    };
    const twoCorrect: QuestionInput = {
      text: "Two correct?",
      options: [
        { text: "A", correct: true },
        { text: "B", correct: true },
        { text: "C", correct: false },
        { text: "D", correct: false },
      ],
    };

    expect(await saveExam(id, { questions: [threeAnswers] })).toEqual({
      ok: false,
      reason: "Question 1 needs exactly 4 answers.",
    });
    expect(await saveExam(id, { questions: [twoCorrect] })).toEqual({
      ok: false,
      reason: "Question 1 needs exactly one correct answer.",
    });
    expect(await storedQuestionCount(id)).toBe(0);
  });
});

describe("setCourseStatus and the exam", () => {
  it("AC-4 · refuses to set a course with pages but no exam Live, and it stays Draft", async () => {
    const id = await draftCourse("No exam, no Live");
    await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });

    expect(await setCourseStatus(id, "live")).toEqual({
      ok: false,
      reason: "Add an exam before setting the course Live.",
    });

    const [{ status }] = await sql<{ status: string }[]>`select status from courses where id = ${id}`;
    expect(status).toBe("draft");
  });
});

describe("deleteExam", () => {
  it("AC-4 · removes the exam from a Draft course", async () => {
    const id = await draftCourse("Exam removed from Draft");
    await saveExam(id, { questions: [question("Removable?", ["Yes", "No", "Maybe", "Later"], 0)] });

    expect(await deleteExam(id)).toEqual({ ok: true });

    expect(await storedQuestionCount(id)).toBe(0);
    expect((await getCourseForAdmin(id))?.course.questionCount).toBe(0);
  });

  it("AC-4 · refuses to remove a Live course's exam with the exam reason, and its questions stay", async () => {
    const id = await draftCourse("Exam kept on Live");
    await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
    await saveExam(id, {
      questions: [
        question("Kept one?", ["A", "B", "C", "D"], 0),
        question("Kept two?", ["E", "F", "G", "H"], 1),
      ],
    });
    expect((await setCourseStatus(id, "live")).ok).toBe(true);

    expect(await deleteExam(id)).toEqual({ ok: false, reason: "Add an exam before setting the course Live." });

    expect(await storedQuestionCount(id)).toBe(2);
  });
});

describe("getLiveCourse and the exam", () => {
  it("AC-5 · a learner's read of a Live course carries its exam in order, with no correct answers and no score yet", async () => {
    const id = await draftCourse("Exam for the learner");
    await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
    const exam: ExamInput = {
      questions: [
        question("Who signs off a volunteer's first shift?", ["The shift lead", "Anyone", "Nobody", "The volunteer"], 0),
        question("Where is the first-aid kit?", ["Car park", "Kitchen", "Front desk", "Store room"], 2),
      ],
    };
    expect(await saveExam(id, exam)).toEqual({ ok: true });
    expect((await setCourseStatus(id, "live")).ok).toBe(true);
    const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;
    const learner = await person("learner");

    const course = await getLiveCourse(slug, learner);

    expect(course?.exam.map((q) => q.text)).toEqual(exam.questions.map((q) => q.text));
    expect(course?.exam.map((q) => q.options.map((o) => o.text))).toEqual(
      exam.questions.map((q) => q.options.map((o) => o.text)),
    );
    // Only ids and text reach the learner: nothing says which answer is correct (R8).
    for (const q of course?.exam ?? []) {
      expect(Object.keys(q).sort()).toEqual(["id", "options", "text"]);
      for (const o of q.options) expect(Object.keys(o).sort()).toEqual(["id", "text"]);
    }
    expect(JSON.stringify(course?.exam)).not.toMatch(/correct/i);
    expect(course?.correctCount).toBeNull();
    expect(course?.questionCount).toBeNull();
  });

  it("AC-5 · a Draft course with an exam is still not found for a learner", async () => {
    const id = await draftCourse("Draft exam hidden");
    await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
    await saveExam(id, { questions: [question("Hidden?", ["A", "B", "C", "D"], 0)] });
    const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;

    expect(await getLiveCourse(slug, await person("learner"))).toBeNull();
  });
});

describe("completeCourse on a course with an exam", () => {
  it("AC-5 · refuses the old Complete button on a Live course with an exam, and records nothing", async () => {
    const id = await draftCourse("Exam can't be skipped");
    await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
    expect(await saveExam(id, { questions: [question("Is this skippable?", ["No", "Yes", "Maybe", "Later"], 0)] })).toEqual({
      ok: true,
    });
    expect((await setCourseStatus(id, "live")).ok).toBe(true);
    const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;
    const learner = await person("learner");

    expect(await completeCourse(slug, learner)).toEqual({
      ok: false,
      reason: "This course now ends with an exam. Reload to take it.",
    });

    const [{ count }] = await sql<{ count: number }[]>`
      select count(*)::int as count from course_completions where course_id = ${id} and learner_id = ${learner}`;
    expect(count).toBe(0);
  });
});
