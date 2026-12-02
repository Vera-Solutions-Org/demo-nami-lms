import { expect, test } from "@playwright/test";
import { continueAs, createLiveExamCourse, switchPersona, writeExam } from "./helpers";

// One shared, freshly seeded database (e2e/test-server.mjs). Tests run in order, one at a time.
// These tests create, publish and complete courses, so they never run against a deployed app (BASE_URL).
test.skip(!!process.env.BASE_URL, "Writes data and needs a fresh seed: local test server only. Use smoke.spec.ts for a deploy.");

test.describe("personas", () => {
  test("landing shows both personas and each lands on its own home", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Choose a demo persona" })).toBeVisible();

    await continueAs(page, "learner");
    await expect(page.getByRole("heading", { name: "Your courses" })).toBeVisible();

    await switchPersona(page);
    await continueAs(page, "admin");
    await expect(page.getByRole("heading", { name: "Courses", exact: true })).toBeVisible();
  });

  test("a learner can't open admin pages", async ({ page }) => {
    await continueAs(page, "learner");
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { name: "Choose a demo persona" })).toBeVisible();
  });
});

test.describe("learner", () => {
  test("sees only Live courses; a Draft course is not found, even by URL", async ({ page }) => {
    await continueAs(page, "learner");
    const cards = page.getByTestId("course-card");
    await expect(cards).toHaveCount(3);
    await expect(page.getByText("Welcome to Launchpad Works")).toBeVisible();
    await expect(page.getByText("Running an Inclusive Event")).toHaveCount(0);

    await page.goto("/learn/courses/running-an-inclusive-event");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });

  test("reads one page at a time and completes the course on the last page", async ({ page }) => {
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Volunteer Safety Essentials/ }).click();

    const counter = page.getByTestId("page-counter");
    await expect(counter).toHaveText("Page 1 of 5");
    await expect(page.getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(page.getByRole("heading", { name: "Why safety comes first" })).toBeVisible();

    for (let n = 2; n <= 5; n++) {
      await expect(page.getByRole("button", { name: "Complete course" })).toHaveCount(0);
      await page.getByRole("button", { name: "Next", exact: true }).click();
      await expect(counter).toHaveText(`Page ${n} of 5`);
    }
    await expect(page.getByRole("heading", { name: "Reporting an incident" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next", exact: true })).toHaveCount(0);

    await page.getByRole("button", { name: "Previous" }).click();
    await expect(counter).toHaveText("Page 4 of 5");
    await page.getByRole("button", { name: "Next", exact: true }).click();

    await page.getByRole("button", { name: "Complete course" }).click();
    await expect(page).toHaveURL(/\/learn\/courses\/volunteer-safety-essentials\/done$/);
    await expect(page.getByText("Course complete", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Back to my courses" }).click();
    const card = page.getByTestId("course-card").filter({ hasText: "Volunteer Safety Essentials" });
    await expect(card.getByText(/Completed/)).toBeVisible();
  });

  test("progress isn't saved: leaving or refreshing starts again at page 1", async ({ page }) => {
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Protecting Personal Information/ }).click();
    const counter = page.getByTestId("page-counter");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(counter).toHaveText("Page 3 of 4");

    await page.reload();
    await expect(counter).toHaveText("Page 1 of 4");

    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("link", { name: "All courses" }).click();
    await page.getByRole("link", { name: /Protecting Personal Information/ }).click();
    await expect(counter).toHaveText("Page 1 of 4");
  });

  test("a completed course shows its completion date instead of the Complete button", async ({ page }) => {
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Welcome to Launchpad Works/ }).click();
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText(/You completed this course on/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Complete course" })).toHaveCount(0);
  });
});

test.describe("admin", () => {
  test("creates a course with rich-text pages, sets it Live, and the learner sees it", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByRole("link", { name: "New course" }).click();
    await page.getByLabel("Title").fill("Food Bank Shift Basics");
    await page.getByLabel("Summary").fill("Everything you need for your first food bank shift.");
    await page.getByRole("button", { name: "Create course" }).click();
    await expect(page.getByRole("heading", { name: "Food Bank Shift Basics" })).toBeVisible();
    await expect(page.getByText("No pages yet")).toBeVisible();

    // Page 1: bold text and a bulleted list
    await page.getByRole("link", { name: "Add a page" }).click();
    await page.getByLabel("Page header").fill("Before you arrive");
    const editor = page.getByTestId("rich-text-editor");
    await editor.click();
    await page.getByRole("button", { name: "Bold" }).click();
    await page.keyboard.type("Wear closed shoes.");
    await page.getByRole("button", { name: "Bold" }).click();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Bulleted list" }).click();
    await page.keyboard.type("Bring water");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Sign in at the desk");
    await page.getByRole("button", { name: "Add page" }).click();
    await expect(page.getByTestId("page-list").getByText("Before you arrive")).toBeVisible();

    // Page 2
    await page.getByRole("link", { name: "Add page" }).click();
    await page.getByLabel("Page header").fill("During your shift");
    await page.getByTestId("rich-text-editor").click();
    await page.keyboard.type("Ask your shift lead if anything is unclear.");
    await page.getByRole("button", { name: "Add page" }).click();
    await expect(page.getByTestId("page-list").getByRole("listitem")).toHaveCount(2);

    // Going Live needs an exam (AC-4)
    await writeExam(page, "Food Bank Shift Basics");

    // Go Live
    await page.getByRole("switch", { name: "Live" }).click();
    await expect(page.getByText("The course is Live. Learners can see it now.")).toBeVisible();

    // The learner sees it, with the formatting
    await switchPersona(page);
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Food Bank Shift Basics/ }).click();
    await expect(page.getByTestId("page-counter")).toHaveText("Page 1 of 2");
    await expect(page.locator("article strong", { hasText: "Wear closed shoes." })).toBeVisible();
    await expect(page.locator("article li", { hasText: "Sign in at the desk" })).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "During your shift" })).toBeVisible();
    // The course has an exam (written above, AC-4), so it ends with the exam, not the Complete button (AC-5).
    await expect(page.getByRole("button", { name: "Take the exam" })).toBeVisible();
  });

  test("can't set a course with no pages Live", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByTestId("admin-course-row").filter({ hasText: "Grant Reporting Basics" }).click();
    await page.getByRole("switch", { name: "Live" }).click();
    await expect(page.getByText("Add at least one page before setting the course Live.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("switch", { name: "Live" })).not.toBeChecked();
  });

  test("AC-1 · writes a course's exam on its own screen", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByTestId("admin-course-row").filter({ hasText: "Grant Reporting Basics" }).click();
    const examSection = page.getByTestId("exam-section");
    await expect(examSection).toContainText("No exam yet");

    await examSection.getByRole("link", { name: "Write an exam" }).click();
    await expect(page.getByRole("heading", { name: "Exam", exact: true })).toBeVisible();
    await page.getByLabel("Question 1", { exact: true }).fill("When is the grant report due?");
    for (const [letter, text] of [["A", "Every week"], ["B", "Each quarter"], ["C", "Never"], ["D", "When asked"]]) {
      await page.getByLabel(`Question 1, option ${letter}`, { exact: true }).fill(text);
    }
    await page.getByLabel("Question 1: option B is correct").check();

    await page.getByRole("button", { name: "Add question" }).click();
    await page.getByLabel("Question 2", { exact: true }).fill("Who signs the report?");
    for (const [letter, text] of [["A", "The treasurer"], ["B", "Any volunteer"], ["C", "The funder"], ["D", "Nobody"]]) {
      await page.getByLabel(`Question 2, option ${letter}`, { exact: true }).fill(text);
    }
    await page.getByLabel("Question 2: option A is correct").check();
    await page.getByRole("button", { name: "Save exam" }).click();

    await expect(page.getByRole("heading", { name: "Grant Reporting Basics" })).toBeVisible();
    await expect(examSection).toContainText("This course has an exam with 2 questions.");

    await examSection.getByRole("link", { name: "Change exam" }).click();
    await expect(page.getByLabel("Question 1", { exact: true })).toHaveValue("When is the grant report due?");
    await expect(page.getByLabel("Question 1, option B", { exact: true })).toHaveValue("Each quarter");
    await expect(page.getByLabel("Question 1: option B is correct")).toBeChecked();
    await expect(page.getByLabel("Question 2", { exact: true })).toHaveValue("Who signs the report?");
    await expect(page.getByLabel("Question 2, option D", { exact: true })).toHaveValue("Nobody");
    await expect(page.getByLabel("Question 2: option A is correct")).toBeChecked();
  });

  test("reorders pages, and learners read them in the new order", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByTestId("admin-course-row").filter({ hasText: "Running an Inclusive Event" }).click();
    const rows = page.getByTestId("page-list").getByRole("listitem");
    await expect(rows.nth(2)).toContainText("On the day");

    await page.getByRole("button", { name: 'Move "On the day" up' }).click();
    await expect(rows.nth(1)).toContainText("On the day");
    await expect(rows.nth(2)).toContainText("Timing and food");

    // Going Live needs an exam (AC-4)
    await writeExam(page, "Running an Inclusive Event");
    await page.getByRole("switch", { name: "Live" }).click();
    await expect(page.getByText("The course is Live. Learners can see it now.")).toBeVisible();

    await switchPersona(page);
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Running an Inclusive Event/ }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "On the day" })).toBeVisible();
  });

  test("AC-5 · the exam is the final screen, and submitting it completes the course (AC-6)", async ({ page }) => {
    await continueAs(page, "admin");
    await createLiveExamCourse(page, "Exam Day Basics");

    await switchPersona(page);
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Exam Day Basics/ }).click();
    await expect(page.getByRole("heading", { name: "The only page" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Complete course" })).toHaveCount(0);

    await page.getByRole("button", { name: "Take the exam" }).click();
    const exam = page.getByTestId("exam-step");
    await expect(exam.getByRole("heading", { name: "Exam" })).toBeVisible();
    for (let n = 1; n <= 3; n++) await expect(exam.getByText(`Exam question ${n}`)).toBeVisible();
    const submit = exam.getByRole("button", { name: "Submit answers" });
    await expect(submit).toBeDisabled();

    await exam.getByRole("radio", { name: "Answer 1A" }).check();
    await exam.getByRole("radio", { name: "Answer 2B" }).check();
    await expect(submit).toBeDisabled();
    await exam.getByRole("radio", { name: "Answer 3D" }).check();
    await submit.click();

    await expect(page).toHaveURL(/\/learn\/courses\/exam-day-basics\/done$/);
    await expect(page.getByText("Course complete", { exact: true })).toBeVisible();
  });

  test("AC-7 · sees the score as a whole percent, and again on coming back, with no retake (AC-8)", async ({ page }) => {
    await continueAs(page, "admin");
    await createLiveExamCourse(page, "Score Check Basics");

    await switchPersona(page);
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Score Check Basics/ }).click();
    await page.getByRole("button", { name: "Take the exam" }).click();
    const exam = page.getByTestId("exam-step");
    // Right, right, wrong: 2 of 3.
    await exam.getByRole("radio", { name: "Answer 1A" }).check();
    await exam.getByRole("radio", { name: "Answer 2B" }).check();
    await exam.getByRole("radio", { name: "Answer 3A" }).check();
    await exam.getByRole("button", { name: "Submit answers" }).click();

    await expect(page).toHaveURL(/\/learn\/courses\/score-check-basics\/done$/);
    await expect(page.getByTestId("exam-score")).toHaveText("Your score: 67%");

    await page.goto("/learn/courses/score-check-basics");
    await expect(page.getByRole("heading", { name: "The only page" })).toBeVisible();
    await expect(page.getByTestId("exam-score")).toHaveText("Your score: 67%");
    await expect(page.getByRole("button", { name: "Take the exam" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Submit answers" })).toHaveCount(0);
  });

  test("edits and deletes a page; the rest are renumbered", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByTestId("admin-course-row").filter({ hasText: "Food Bank Shift Basics" }).click();
    await page.getByRole("link", { name: 'Edit "During your shift"' }).click();
    await page.getByLabel("Page header").fill("On shift");
    await page.getByRole("button", { name: "Save page" }).click();
    await expect(page.getByText("Page saved.")).toBeVisible();

    await page.getByRole("link", { name: "Food Bank Shift Basics" }).click();
    await page.getByRole("button", { name: 'Delete "Before you arrive"' }).click();
    await page.getByRole("button", { name: "Delete page" }).click();
    const rows = page.getByTestId("page-list").getByRole("listitem");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("1");
    await expect(rows.first()).toContainText("On shift");
  });
});
