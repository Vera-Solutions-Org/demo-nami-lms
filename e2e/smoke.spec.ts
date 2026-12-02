import { expect, test } from "@playwright/test";
import { continueAs } from "./helpers";

// Read-only smoke test: safe against the deployed demo, because it only reads pages and sets the persona cookie.
//   BASE_URL=https://<deploy> npx playwright test smoke
// It never creates, edits or completes anything, and it doesn't assume a fresh seed.

test("landing page shows both personas", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Choose a demo persona" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Continue as Sam Ortiz/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Continue as Maya Thompson/ })).toBeVisible();
});

test("a learner sees Live courses and can open the first page of one", async ({ page }) => {
  await continueAs(page, "learner");
  const cards = page.getByTestId("course-card");
  await expect(cards.first()).toBeVisible();
  await cards.first().click(); // the whole card is the link
  await expect(page.getByTestId("page-counter")).toHaveText(/^Page 1 of \d+$/);
});

test("an admin sees the course list", async ({ page }) => {
  await continueAs(page, "admin");
  await expect(page.getByRole("heading", { name: "Courses", exact: true })).toBeVisible();
});
