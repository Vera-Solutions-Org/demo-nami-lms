import { describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import { addPage, createCourse, getExamForAdmin, saveExam, setCourseStatus } from "./courses";
import { completeCourse, getLiveCourse, submitExam } from "./learning";

// Data-layer tests run against a fresh, empty database (see vitest.config.ts): each test makes its own
// people and courses, with values it sets itself (T4). Copy this file's helpers for new data tests.

let n = 0;
async function person(role: "admin" | "learner") {
  n++;
  const [row] = await sql<{ id: number }[]>`
    insert into people (full_name, email, role)
    values (${`Test ${role} ${n}`}, ${`test-${role}-${n}-${Date.now()}@example.org`}, ${role})
    returning id`;
  return row.id;
}

async function liveCourse(title: string) {
  const admin = await person("admin");
  const id = await createCourse({ title, summary: "", createdBy: admin });
  await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
  // Going Live needs an exam (AC-4, task T6).
  await saveExam(id, [{ prompt: "Ready?", options: ["Yes", "No", "Maybe", "Later"], correctOption: 0 }]);
  const result = await setCourseStatus(id, "live");
  expect(result.ok).toBe(true);
  const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;
  return { id, slug };
}

describe("getLiveCourse and the exam", () => {
  it("AC-5 · reads a Live course's exam in order, without the correct answers", async () => {
    const course = await liveCourse("Exam for learners");
    await saveExam(course.id, [
      { prompt: "First question", options: ["A1", "B1", "C1", "D1"], correctOption: 3 },
      { prompt: "Second question", options: ["A2", "B2", "C2", "D2"], correctOption: 1 },
    ]);
    const learner = await person("learner");

    const read = await getLiveCourse(course.slug, learner);

    expect(read?.exam.map((q) => [q.position, q.prompt, q.options])).toEqual([
      [1, "First question", ["A1", "B1", "C1", "D1"]],
      [2, "Second question", ["A2", "B2", "C2", "D2"]],
    ]);
    for (const q of read?.exam ?? []) expect(Object.keys(q).sort()).toEqual(["id", "options", "position", "prompt"]);
  });

  it("AC-5 · reads an empty exam for a Live course without one", async () => {
    const admin = await person("admin");
    const id = await createCourse({ title: "Live before the exam feature", summary: "", createdBy: admin });
    await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
    // Live before this feature (R6 recorded exception): set in SQL, as the seed does.
    await sql`update courses set status = 'live' where id = ${id}`;
    const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;
    const learner = await person("learner");

    const read = await getLiveCourse(slug, learner);
    expect(read?.exam).toEqual([]);
    expect(read?.examCorrect).toBeNull();
  });

  it("AC-7 · reads the learner's questions right and asked from their completion", async () => {
    const course = await liveCourse("Exam score read");
    const learner = await person("learner");
    // Written by the test: submitting an exam comes in T8.
    await sql`
      insert into course_completions (course_id, learner_id, exam_correct, exam_total)
      values (${course.id}, ${learner}, 2, 3)`;

    const read = await getLiveCourse(course.slug, learner);
    expect([read?.examCorrect, read?.examTotal]).toEqual([2, 3]);
  });
});

/** A Live course whose exam has three questions with correct options 0, 1 and 2. Returns the question ids in order. */
async function examCourse(title: string) {
  const course = await liveCourse(title);
  await saveExam(course.id, [0, 1, 2].map((correctOption, i) => ({
    prompt: `Question ${i + 1}`,
    options: ["A", "B", "C", "D"],
    correctOption,
  })));
  const questionIds = (await getExamForAdmin(course.id)).map((q) => q.id);
  return { ...course, questionIds };
}

async function completionRows(courseId: number, learnerId: number) {
  return sql<{ examCorrect: number | null; examTotal: number | null }[]>`
    select exam_correct as "examCorrect", exam_total as "examTotal"
    from course_completions where course_id = ${courseId} and learner_id = ${learnerId}`;
}

describe("submitExam", () => {
  it("AC-6 · submitting records the completion", async () => {
    const course = await examCourse("Submit completes");
    const learner = await person("learner");
    const [q1, q2, q3] = course.questionIds;

    const result = await submitExam(course.slug, learner, [
      { questionId: q1, answer: 0 },
      { questionId: q2, answer: 1 },
      { questionId: q3, answer: 0 },
    ]);

    expect(result).toEqual({ ok: true });
    expect(await completionRows(course.id, learner)).toHaveLength(1);
  });

  it("AC-7 · scores the chosen answers against the stored correct options", async () => {
    const course = await examCourse("Submit scores");
    const learner = await person("learner");
    const [q1, q2, q3] = course.questionIds;

    // Right, right, wrong: the score is the code's job, not the test's (T1).
    await submitExam(course.slug, learner, [
      { questionId: q1, answer: 0 },
      { questionId: q2, answer: 1 },
      { questionId: q3, answer: 3 },
    ]);

    expect(await completionRows(course.id, learner)).toEqual([{ examCorrect: 2, examTotal: 3 }]);
  });

  it("AC-8 · a second submit with different answers keeps the first score", async () => {
    const course = await examCourse("Submit twice");
    const learner = await person("learner");
    const [q1, q2, q3] = course.questionIds;
    await submitExam(course.slug, learner, [
      { questionId: q1, answer: 0 },
      { questionId: q2, answer: 1 },
      { questionId: q3, answer: 3 },
    ]);

    const second = await submitExam(course.slug, learner, [
      { questionId: q1, answer: 0 },
      { questionId: q2, answer: 1 },
      { questionId: q3, answer: 2 },
    ]);

    expect(second).toEqual({ ok: true });
    expect(await completionRows(course.id, learner)).toEqual([{ examCorrect: 2, examTotal: 3 }]);
  });

  it("AC-6 · refuses question ids that aren't the course's current ones, and records nothing", async () => {
    const course = await examCourse("Exam changed");
    const learner = await person("learner");
    const stale = course.questionIds;
    // The admin saves the exam again while the learner has it open: the questions get new ids.
    await saveExam(course.id, [{ prompt: "New question", options: ["A", "B", "C", "D"], correctOption: 0 }]);

    const result = await submitExam(course.slug, learner, stale.map((questionId) => ({ questionId, answer: 0 })));

    expect(result).toEqual({ ok: false, reason: "This course's exam was just updated. Reload the page to see it." });
    expect(await completionRows(course.id, learner)).toHaveLength(0);
  });

  it("AC-6 · refuses a submit that misses a question, and records nothing", async () => {
    const course = await examCourse("Partial submit");
    const learner = await person("learner");
    const [q1, q2] = course.questionIds;

    const result = await submitExam(course.slug, learner, [
      { questionId: q1, answer: 0 },
      { questionId: q2, answer: 1 },
    ]);

    expect(result).toEqual({ ok: false, reason: "Answer every question before submitting." });
    expect(await completionRows(course.id, learner)).toHaveLength(0);
  });

  it("refuses an answer outside the four options, and records nothing", async () => {
    const course = await examCourse("Answer out of range");
    const learner = await person("learner");
    const [q1, q2, q3] = course.questionIds;

    const result = await submitExam(course.slug, learner, [
      { questionId: q1, answer: 0 },
      { questionId: q2, answer: 4 },
      { questionId: q3, answer: 0 },
    ]);

    expect(result).toEqual({ ok: false, reason: "Pick one of the four options for each question." });
    expect(await completionRows(course.id, learner)).toHaveLength(0);
  });

  it("refuses a course that isn't Live, and records nothing (R5, R7)", async () => {
    const course = await examCourse("Back to Draft");
    await setCourseStatus(course.id, "draft");
    const learner = await person("learner");

    const result = await submitExam(course.slug, learner, course.questionIds.map((questionId) => ({ questionId, answer: 0 })));

    expect(result).toEqual({ ok: false, reason: "This course is no longer available." });
    expect(await completionRows(course.id, learner)).toHaveLength(0);
  });

  it("refuses a Live course that has no exam, and records nothing", async () => {
    const admin = await person("admin");
    const id = await createCourse({ title: "No exam to submit", summary: "", createdBy: admin });
    await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
    await sql`update courses set status = 'live' where id = ${id}`; // Live before the exam feature (R6 exception)
    const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;
    const learner = await person("learner");

    expect(await submitExam(slug, learner, [{ questionId: 1, answer: 0 }])).toEqual({ ok: false, reason: "This course has no exam." });
    expect(await completionRows(id, learner)).toHaveLength(0);
  });
});

/** A Live course without an exam: one Live before the exam feature (R6 recorded exception), set in SQL as the seed does. */
async function liveCourseWithoutExam(title: string) {
  const admin = await person("admin");
  const id = await createCourse({ title, summary: "", createdBy: admin });
  await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
  await sql`update courses set status = 'live' where id = ${id}`;
  const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;
  return { id, slug };
}

describe("completeCourse and the exam", () => {
  it("AC-6 · refuses Complete on a course that has an exam, and records nothing", async () => {
    const course = await examCourse("Complete skips the exam");
    const learner = await person("learner");

    expect(await completeCourse(course.slug, learner)).toEqual({
      refused: "This course now ends with an exam. Reload the page to take it.",
    });
    expect(await completionRows(course.id, learner)).toHaveLength(0);
  });

  it("AC-6 · still records Complete on a Live course without an exam", async () => {
    const course = await liveCourseWithoutExam("Complete without an exam");
    const learner = await person("learner");

    expect(await completeCourse(course.slug, learner)).toBe(true);
    expect(await completionRows(course.id, learner)).toEqual([{ examCorrect: null, examTotal: null }]);
  });
});

describe("completeCourse", () => {
  it("records one completion even when called twice (R9)", async () => {
    // The Complete button is only for courses without an exam (T10), so this course has none.
    const course = await liveCourseWithoutExam("Completion twice");
    const learner = await person("learner");

    expect(await completeCourse(course.slug, learner)).toBe(true);
    expect(await completeCourse(course.slug, learner)).toBe(true);

    const [{ count }] = await sql<{ count: number }[]>`
      select count(*)::int as count from course_completions where course_id = ${course.id} and learner_id = ${learner}`;
    expect(count).toBe(1);
  });

  it("refuses a course that isn't Live (R5, R7)", async () => {
    const admin = await person("admin");
    const draft = await createCourse({ title: "Still a draft", summary: "", createdBy: admin });
    const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${draft}`;
    const learner = await person("learner");

    expect(await completeCourse(slug, learner)).toBe(false);
    expect(await getLiveCourse(slug, learner)).toBeNull();
  });
});
