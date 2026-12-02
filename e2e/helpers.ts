import { expect, type Page } from "@playwright/test";

export const ADMIN = "Sam Ortiz";
export const LEARNER = "Maya Thompson";

/** "Logs in" by picking a demo persona on the landing page. */
export async function continueAs(page: Page, who: "admin" | "learner") {
  await page.goto("/");
  const name = who === "admin" ? ADMIN : LEARNER;
  await page.getByRole("button", { name: new RegExp(`Continue as ${name}`) }).click();
  await expect(page).toHaveURL(who === "admin" ? /\/admin$/ : /\/learn$/);
}

/**
 * From an admin course page: writes a one-question exam through the exam screen and returns to the course page.
 * Going Live needs an exam (AC-4). The correct answer is option A.
 */
export async function writeExam(page: Page, courseTitle: string) {
  await page.getByTestId("exam-section").getByRole("link", { name: "Write an exam" }).click();
  await page.getByLabel("Question 1", { exact: true }).fill(`Ready to finish ${courseTitle}?`);
  for (const [letter, text] of [["A", "Yes"], ["B", "No"], ["C", "Not sure"], ["D", "Later"]]) {
    await page.getByLabel(`Question 1, option ${letter}`, { exact: true }).fill(text);
  }
  await page.getByLabel("Question 1: option A is correct").check();
  await page.getByRole("button", { name: "Save exam" }).click();
  await expect(page.getByRole("heading", { name: courseTitle })).toBeVisible();
  await expect(page.getByTestId("exam-section")).toContainText("This course has an exam");
}

/**
 * As admin: creates a course with one page and a three-question exam (correct answers A, B and C) through the
 * admin screens, and sets it Live. Leaves the admin on the course page.
 */
export async function createLiveExamCourse(page: Page, title: string) {
  await page.goto("/admin");
  await page.getByRole("link", { name: "New course" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await page.getByRole("link", { name: "Add a page" }).click();
  await page.getByLabel("Page header").fill("The only page");
  await page.getByTestId("rich-text-editor").click();
  await page.keyboard.type("Read this, then take the exam.");
  await page.getByRole("button", { name: "Add page" }).click();
  await expect(page.getByTestId("page-list").getByRole("listitem")).toHaveCount(1);

  await page.getByTestId("exam-section").getByRole("link", { name: "Write an exam" }).click();
  const correct = ["A", "B", "C"];
  for (let n = 1; n <= 3; n++) {
    if (n > 1) await page.getByRole("button", { name: "Add question" }).click();
    await page.getByLabel(`Question ${n}`, { exact: true }).fill(`Exam question ${n}`);
    for (const letter of ["A", "B", "C", "D"]) {
      await page.getByLabel(`Question ${n}, option ${letter}`, { exact: true }).fill(`Answer ${n}${letter}`);
    }
    await page.getByLabel(`Question ${n}: option ${correct[n - 1]} is correct`).check();
  }
  await page.getByRole("button", { name: "Save exam" }).click();
  await expect(page.getByTestId("exam-section")).toContainText("This course has an exam with 3 questions.");

  await page.getByRole("switch", { name: "Live" }).click();
  await expect(page.getByText("The course is Live. Learners can see it now.")).toBeVisible();
}

export async function switchPersona(page: Page) {
  await page.getByTestId("persona-menu").click();
  await page.getByRole("menuitem", { name: "Switch persona" }).click();
  await expect(page).toHaveURL(/\/$/);
}
