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

export async function switchPersona(page: Page) {
  await page.getByTestId("persona-menu").click();
  await page.getByRole("menuitem", { name: "Switch persona" }).click();
  await expect(page).toHaveURL(/\/$/);
}
