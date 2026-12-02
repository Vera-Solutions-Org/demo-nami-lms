import { expect, test, type Page } from "@playwright/test";
import { continueAs, switchPersona } from "./helpers";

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

test.describe("learner exam", () => {
  test("AC-5 · takes the exam after the last page and sees their score", async ({ page }) => {
    // The admin makes a one-page course with a two-question exam and sets it Live
    await continueAs(page, "admin");
    await page.getByRole("link", { name: "New course" }).click();
    await page.getByLabel("Title").fill("Pantry Safety Check");
    await page.getByRole("button", { name: "Create course" }).click();
    await expect(page.getByRole("heading", { name: "Pantry Safety Check" })).toBeVisible();
    await page.getByRole("link", { name: "Add a page" }).click();
    await page.getByLabel("Page header").fill("Cold storage");
    await page.getByTestId("rich-text-editor").click();
    await page.keyboard.type("Fridges stay below five degrees.");
    await page.getByRole("button", { name: "Add page" }).click();
    await page.getByRole("link", { name: "Edit exam" }).click();
    await fillQuestion(page, 1, "How cold should a fridge be?", ["Below 5 degrees", "Below 15 degrees", "Room temperature", "Any"], 1);
    await page.getByRole("button", { name: "Add question" }).click();
    await fillQuestion(page, 2, "Who checks the fridge?", ["Nobody", "The shift lead", "The donor", "A learner"], 2);
    await page.getByRole("button", { name: "Save exam" }).click();
    await expect(page.getByTestId("exam-summary")).toHaveText("2 questions");
    await page.getByRole("switch", { name: "Live" }).click();
    await expect(page.getByText("The course is Live. Learners can see it now.")).toBeVisible();

    // The learner reads to the end; Next on the last page opens the exam
    await switchPersona(page);
    await continueAs(page, "learner");
    await page.getByRole("link", { name: /Pantry Safety Check/ }).click();
    await expect(page.getByTestId("page-counter")).toHaveText("Page 1 of 1");
    await expect(page.getByRole("button", { name: "Complete course" })).toHaveCount(0);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByTestId("page-counter")).toHaveText("Exam");

    // Submit is enabled only once every question has an answer (Q6 A); one right out of two (AC-6, AC-7)
    const submit = page.getByRole("button", { name: "Submit" });
    await expect(submit).toBeDisabled();
    await page.getByRole("radio", { name: "Below 5 degrees" }).check();
    await expect(submit).toBeDisabled();
    await page.getByRole("radio", { name: "Nobody" }).check();
    await expect(submit).toBeEnabled();
    await submit.click();

    await expect(page.getByText("Course complete", { exact: true })).toBeVisible();
    await expect(page.getByTestId("exam-score")).toHaveText("Your score: 50%");
    const donePage = page.url();

    // AC-8 · No retakes: coming back, the last page shows the completed state, not the exam (T11)
    await page.getByRole("link", { name: "Back to my courses" }).click();
    await page.getByRole("link", { name: /Pantry Safety Check/ }).click();
    await expect(page.getByTestId("page-counter")).toHaveText("Page 1 of 1");
    await expect(page.getByText(/You completed this course on/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Next", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Submit" })).toHaveCount(0);
    await expect(page.getByTestId("page-counter")).not.toHaveText("Exam");
    await page.goto(donePage);
    await expect(page.getByTestId("exam-score")).toHaveText("Your score: 50%");

    // Leave the shared database as lms.spec.ts expects it: only the seeded courses are Live
    await switchPersona(page);
    await continueAs(page, "admin");
    await page.getByTestId("admin-course-row").filter({ hasText: "Pantry Safety Check" }).click();
    await page.getByRole("switch", { name: "Live" }).click();
    await expect(page.getByText("The course is a Draft. Learners can't see it.")).toBeVisible();
  });
});
