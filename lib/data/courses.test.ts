import { describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import type { UncheckedExamQuestion } from "@/lib/domain/exam";
import { addPage, createCourse, getExamForAdmin, saveExam, setCourseStatus } from "./courses";

// Data tests for admin writes, against a fresh, empty database: each test makes its own people and courses (T4).
// Helpers copied from learning.test.ts.

let n = 0;
async function person(role: "admin" | "learner") {
  n++;
  const [row] = await sql<{ id: number }[]>`
    insert into people (full_name, email, role)
    values (${`Exam ${role} ${n}`}, ${`exam-${role}-${n}-${Date.now()}@example.org`}, ${role})
    returning id`;
  return row.id;
}

async function draftCourse(title: string) {
  const admin = await person("admin");
  const id = await createCourse({ title, summary: "", createdBy: admin });
  await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
  return id;
}

function question(prompt: string, correctOption = 0): UncheckedExamQuestion {
  return { prompt, options: ["Option A", "Option B", "Option C", "Option D"], correctOption };
}

async function questionCount(courseId: number) {
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*)::int as count from exam_questions where course_id = ${courseId}`;
  return count;
}

describe("saveExam", () => {
  it("AC-1 · saves an exam and reads it back", async () => {
    const course = await draftCourse("Exam saved");
    const written = [
      { prompt: "Where is the first-aid kit?", options: ["Office", "Van", "Kitchen", "Nowhere"], correctOption: 2 },
      { prompt: "Who signs volunteers in?", options: ["Site lead", "Anyone", "Nobody", "Driver"], correctOption: 0 },
    ];

    expect(await saveExam(course, written)).toEqual({ ok: true });

    const exam = await getExamForAdmin(course);
    expect(exam.map(({ position, prompt, options, correctOption }) => ({ position, prompt, options, correctOption }))).toEqual([
      { position: 1, ...written[0] },
      { position: 2, ...written[1] },
    ]);
  });

  it("AC-1 · replaces the previous questions when saved again", async () => {
    const course = await draftCourse("Exam replaced");
    await saveExam(course, [question("First 1"), question("First 2"), question("First 3")]);

    expect(await saveExam(course, [question("Second 1", 3)])).toEqual({ ok: true });

    const exam = await getExamForAdmin(course);
    expect(exam.map((q) => [q.position, q.prompt, q.correctOption])).toEqual([[1, "Second 1", 3]]);
  });

  it("AC-2 · refuses an exam of six questions and stores nothing", async () => {
    const course = await draftCourse("Six questions");
    const six = Array.from({ length: 6 }, (_, i) => question(`Question ${i + 1}`));

    expect(await saveExam(course, six)).toEqual({ ok: false, reason: "An exam can have at most 5 questions." });
    expect(await questionCount(course)).toBe(0);
  });

  it("AC-3 · refuses a correct-option number outside the four and stores nothing", async () => {
    const course = await draftCourse("Bad correct option");

    expect(await saveExam(course, [question("Pick one", 4)])).toEqual({
      ok: false,
      reason: "Question 1 needs one of its 4 options marked correct.",
    });
    expect(await questionCount(course)).toBe(0);
  });

  it("AC-2 · refuses an empty or invalid save on a Live course and keeps its exam (R6)", async () => {
    const course = await draftCourse("Live with exam");
    await saveExam(course, [question("Keep me", 1)]);
    expect((await setCourseStatus(course, "live")).ok).toBe(true);

    expect(await saveExam(course, [])).toEqual({ ok: false, reason: "An exam needs at least one question." });
    expect((await saveExam(course, [question("Bad", 7)])).ok).toBe(false);

    const exam = await getExamForAdmin(course);
    expect(exam.map((q) => [q.prompt, q.correctOption])).toEqual([["Keep me", 1]]);
  });

  it("saves an exam on a Live course that had none (R6 recorded exception)", async () => {
    const course = await draftCourse("Live before the exam feature");
    // A course Live before this feature: set in SQL, the way the seed makes its Live courses, because setting a
    // course Live through setCourseStatus needs an exam.
    await sql`update courses set status = 'live' where id = ${course}`;

    expect(await saveExam(course, [question("Added later", 2)])).toEqual({ ok: true });
    expect(await questionCount(course)).toBe(1);
  });

  it("refuses a course that doesn't exist", async () => {
    expect(await saveExam(-1, [question("Nowhere")])).toEqual({ ok: false, reason: "Course not found." });
  });
});

async function status(courseId: number) {
  const [row] = await sql<{ status: string }[]>`select status from courses where id = ${courseId}`;
  return row.status;
}

describe("setCourseStatus and the exam", () => {
  it("AC-4 · refuses Live without an exam", async () => {
    const course = await draftCourse("No exam yet");

    expect(await setCourseStatus(course, "live")).toEqual({ ok: false, reason: "Add an exam before setting the course Live." });
    expect(await status(course)).toBe("draft");
  });

  it("AC-4 · a Live course without an exam, set to Draft, is refused when set Live again", async () => {
    const course = await draftCourse("Live before the exam feature, then Draft");
    // Live before this feature (R6 recorded exception): set in SQL, as the seed does.
    await sql`update courses set status = 'live' where id = ${course}`;

    expect(await setCourseStatus(course, "draft")).toEqual({ ok: true });
    expect(await setCourseStatus(course, "live")).toEqual({ ok: false, reason: "Add an exam before setting the course Live." });
    expect(await status(course)).toBe("draft");
  });

  it("AC-4 · sets a course with an exam Live", async () => {
    const course = await draftCourse("Has an exam");
    await saveExam(course, [question("Ready?")]);

    expect(await setCourseStatus(course, "live")).toEqual({ ok: true });
    expect(await status(course)).toBe("live");
  });
});
