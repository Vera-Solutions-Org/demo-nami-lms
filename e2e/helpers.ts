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

export async function switchPersona(page: Page) {
  await page.getByTestId("persona-menu").click();
  await page.getByRole("menuitem", { name: "Switch persona" }).click();
  await expect(page).toHaveURL(/\/$/);
}
