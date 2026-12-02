import { describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import type { ExamInput, QuestionInput } from "@/lib/domain/exam";
import { addPage, createCourse, deleteExam, getCourseForAdmin, getExamForAdmin, saveExam, setCourseStatus } from "./courses";
import { completeCourse, getLiveCourse, submitExam } from "./learning";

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

/** A three-question exam; the right answers are the first, second and third. */
const threeQuestions: ExamInput = {
  questions: [
    question("Who signs off a volunteer's first shift?", ["The shift lead", "Anyone", "Nobody", "The volunteer"], 0),
    question("Where is the first-aid kit?", ["Car park", "Front desk", "Kitchen", "Store room"], 1),
    question("When do shifts start?", ["7am", "8am", "9am", "10am"], 2),
  ],
};

/** A Live course with one page and the given exam; returns its id, slug and the stored exam (with ids). */
async function liveCourseWithExam(title: string, exam: ExamInput = threeQuestions) {
  const id = await draftCourse(title);
  await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
  expect(await saveExam(id, exam)).toEqual({ ok: true });
  expect((await setCourseStatus(id, "live")).ok).toBe(true);
  const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;
  return { id, slug, stored: await getExamForAdmin(id) };
}

/** The learner's answers: for each question, the answer at `picks[i]` (0-based). */
function pick(stored: Awaited<ReturnType<typeof getExamForAdmin>>, picks: number[]) {
  return stored.map((q, i) => ({ questionId: q.id, optionId: q.options[picks[i]].id }));
}

async function completions(courseId: number, learnerId: number) {
  return sql<{ correctCount: number | null; questionCount: number | null }[]>`
    select correct_count as "correctCount", question_count as "questionCount"
    from course_completions where course_id = ${courseId} and learner_id = ${learnerId}`;
}

describe("submitExam", () => {
  it("AC-6 · submitting 2 right out of 3 records a completion with that score", async () => {
    const { id, slug, stored } = await liveCourseWithExam("Exam submitted");
    const learner = await person("learner");

    expect(await submitExam(slug, learner, pick(stored, [0, 1, 0]))).toEqual({
      ok: true,
      correctCount: 2,
      questionCount: 3,
    });

    expect(await completions(id, learner)).toEqual([{ correctCount: 2, questionCount: 3 }]);
  });

  it("AC-7 · the learner's read of the course returns the score after submitting", async () => {
    const { slug, stored } = await liveCourseWithExam("Exam score read back");
    const learner = await person("learner");
    await submitExam(slug, learner, pick(stored, [0, 1, 0]));

    const course = await getLiveCourse(slug, learner);
    expect(course?.completedAt).toBeInstanceOf(Date);
    expect(course?.correctCount).toBe(2);
    expect(course?.questionCount).toBe(3);
  });

  it("AC-8 · a second submit with different answers returns the first score, and there's still one completion", async () => {
    const { id, slug, stored } = await liveCourseWithExam("Exam no retakes");
    const learner = await person("learner");
    await submitExam(slug, learner, pick(stored, [3, 3, 3]));

    expect(await submitExam(slug, learner, pick(stored, [0, 1, 2]))).toEqual({
      ok: true,
      correctCount: 0,
      questionCount: 3,
    });

    expect(await completions(id, learner)).toEqual([{ correctCount: 0, questionCount: 3 }]);
  });

  it("AC-6 · refuses answers that leave a question unanswered, and records nothing", async () => {
    const { id, slug, stored } = await liveCourseWithExam("Exam half answered");
    const learner = await person("learner");

    expect(await submitExam(slug, learner, pick(stored, [0, 1, 0]).slice(0, 2))).toEqual({
      ok: false,
      reason: "Answer every question before submitting.",
    });

    expect(await completions(id, learner)).toEqual([]);
  });

  it("refuses answers sent after the admin re-saved the exam, and records nothing", async () => {
    const { id, slug, stored } = await liveCourseWithExam("Exam changed underneath");
    const learner = await person("learner");
    const oldAnswers = pick(stored, [0, 1, 2]);
    expect(await saveExam(id, threeQuestions)).toEqual({ ok: true });

    expect(await submitExam(slug, learner, oldAnswers)).toEqual({
      ok: false,
      reason: "This exam has changed. Reload to see the new version.",
    });

    expect(await completions(id, learner)).toEqual([]);
  });

  it("refuses a Draft course as not found, and records nothing", async () => {
    const id = await draftCourse("Exam on a Draft course");
    await saveExam(id, threeQuestions);
    const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;
    const learner = await person("learner");

    expect(await submitExam(slug, learner, pick(await getExamForAdmin(id), [0, 1, 2]))).toBeNull();

    expect(await completions(id, learner)).toEqual([]);
  });

  it("AC-8 · a learner who completed before the course had an exam gets no score, and nothing is stored", async () => {
    // Only a course Live from before exams (Q1 A) can hold such a completion, so the setup builds it directly.
    const id = await draftCourse("Exam added after completion");
    await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
    await sql`update courses set status = 'live' where id = ${id}`;
    const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;
    const learner = await person("learner");
    await sql`insert into course_completions (course_id, learner_id) values (${id}, ${learner})`;
    expect(await saveExam(id, threeQuestions)).toEqual({ ok: true });

    expect(await submitExam(slug, learner, pick(await getExamForAdmin(id), [0, 1, 2]))).toEqual({
      ok: true,
      correctCount: null,
      questionCount: null,
    });

    expect(await completions(id, learner)).toEqual([{ correctCount: null, questionCount: null }]);
  });
});
