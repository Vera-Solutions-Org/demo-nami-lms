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

/** From a course's edit page, writes a one-question exam through the exam page and comes back (a course needs one to go Live). */
export async function writeOneQuestionExam(page: Page) {
  await page.getByRole("link", { name: "Edit exam" }).click();
  await page.getByLabel("Question 1", { exact: true }).fill("Have you read every page?");
  for (const [i, answer] of ["Yes", "No", "Some of them", "Not yet"].entries()) {
    await page.getByLabel(`Question 1, answer ${i + 1}`, { exact: true }).fill(answer);
  }
  await page.getByLabel("Question 1: answer 1 is correct").check();
  await page.getByRole("button", { name: "Save exam" }).click();
  await expect(page.getByTestId("exam-summary")).toHaveText("1 question");
}

export async function switchPersona(page: Page) {
  await page.getByTestId("persona-menu").click();
  await page.getByRole("menuitem", { name: "Switch persona" }).click();
  await expect(page).toHaveURL(/\/$/);
}
