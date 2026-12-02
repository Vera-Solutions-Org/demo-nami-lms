import { describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import { addPage, createCourse, saveExam, setCourseStatus } from "./courses";
import { completeCourse, getLiveCourse } from "./learning";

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

describe("completeCourse", () => {
  it("records one completion even when called twice (R9)", async () => {
    const course = await liveCourse("Completion twice");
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
