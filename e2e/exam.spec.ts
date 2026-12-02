import { expect, test, type Page } from "@playwright/test";
import { continueAs } from "./helpers";

// Exams: the admin writes them, learners take them. Creates its own courses through the admin screens (T6).
// Writes data, so it never runs against a deployed app (BASE_URL).
test.skip(!!process.env.BASE_URL, "Writes data and needs a fresh seed: local test server only. Use smoke.spec.ts for a deploy.");

async function fillQuestion(page: Page, n: number, text: string, answers: string[], correct: number) {
  await page.getByLabel(`Question ${n}`, { exact: true }).fill(text);
  for (const [i, answer] of answers.entries()) {
    await page.getByLabel(`Question ${n}, answer ${i + 1}`, { exact: true }).fill(answer);
  }
  await page.getByLabel(`Question ${n}: answer ${correct} is correct`).check();
}

test.describe("admin exam", () => {
  test("AC-1 · writes a two-question exam from the course's edit page and reads it back", async ({ page }) => {
    await continueAs(page, "admin");
    await page.getByRole("link", { name: "New course" }).click();
    await page.getByLabel("Title").fill("Warehouse Sorting Basics");
    await page.getByRole("button", { name: "Create course" }).click();
    await expect(page.getByRole("heading", { name: "Warehouse Sorting Basics" })).toBeVisible();
    await expect(page.getByTestId("exam-summary")).toHaveText("No exam yet");

    await page.getByRole("link", { name: "Add a page" }).click();
    await page.getByLabel("Page header").fill("Sorting donations");
    await page.getByTestId("rich-text-editor").click();
    await page.keyboard.type("Check dates before you shelve anything.");
    await page.getByRole("button", { name: "Add page" }).click();
    await expect(page.getByText("The last page ends with a Complete button.")).toBeVisible();

    await page.getByRole("link", { name: "Edit exam" }).click();
    await expect(page.getByRole("heading", { name: "Exam" })).toBeVisible();
    await fillQuestion(page, 1, "Where do dented cans go?", ["Main shelf", "Check bin", "Recycling", "Back to the donor"], 2);
    await page.getByRole("button", { name: "Add question" }).click();
    await fillQuestion(page, 2, "What do you check first?", ["The label colour", "The weight", "The date", "The brand"], 3);
    await page.getByRole("button", { name: "Save exam" }).click();

    await expect(page).toHaveURL(/\/admin\/courses\/\d+$/);
    await expect(page.getByTestId("exam-summary")).toHaveText("2 questions");
    await expect(page.getByText("Learners read these in order, then take the exam.")).toBeVisible();

    await page.getByRole("link", { name: "Edit exam" }).click();
    await expect(page.getByLabel("Question 1", { exact: true })).toHaveValue("Where do dented cans go?");
    await expect(page.getByLabel("Question 1, answer 4", { exact: true })).toHaveValue("Back to the donor");
    await expect(page.getByLabel("Question 1: answer 2 is correct")).toBeChecked();
    await expect(page.getByLabel("Question 2", { exact: true })).toHaveValue("What do you check first?");
    await expect(page.getByLabel("Question 2: answer 3 is correct")).toBeChecked();
    await expect(page.getByLabel("Question 3", { exact: true })).toHaveCount(0);

    // T6: the Draft course's exam can be removed, after a confirm (AC-4 is kept by refusing this on a Live course)
    await page.goBack();
    await expect(page.getByTestId("exam-summary")).toHaveText("2 questions");
    await page.getByRole("button", { name: "Remove exam" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove exam" }).click();
    await expect(page.getByTestId("exam-summary")).toHaveText("No exam yet");
    await expect(page.getByText("The last page ends with a Complete button.")).toBeVisible();
  });
});
