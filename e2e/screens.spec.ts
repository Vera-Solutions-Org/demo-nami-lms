import { test } from "@playwright/test";
import { continueAs } from "./helpers";

// Not assertions: full-page screenshots of every screen, desktop and phone, for a visual check.
// Saved to test-results/screens/ (git-ignored). Runs after lms.spec.ts.
// Completes courses, so it never runs against a deployed app (BASE_URL).
test.skip(!!process.env.BASE_URL, "Writes data: local test server only.");

// Each size completes a different course (a completed course shows no Complete button).
// The phone's course got a one-question exam in lms.spec.ts (a course needs one to go Live, AC-4), so
// Next on its last page leads to the exam, which the phone run answers and submits (AC-5, AC-7).
const sizes = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, course: /Protecting Personal Information/, endsWithExam: false },
  { name: "phone", viewport: { width: 390, height: 844 }, course: /Running an Inclusive Event/, endsWithExam: true },
];

for (const size of sizes) {
  test.describe(size.name, () => {
    test.use({ viewport: size.viewport });

    test(`screens (${size.name})`, async ({ page }) => {
      // caret: "initial" stops Playwright styling inputs, which React would report as a hydration mismatch.
      const shot = (name: string) =>
        page.screenshot({ path: `test-results/screens/${size.name}-${name}.png`, fullPage: true, caret: "initial" });

      await page.goto("/");
      await shot("01-landing");

      await continueAs(page, "learner");
      await shot("02-learner-home");
      await page.getByRole("link", { name: size.course }).click();
      await page.getByTestId("page-counter").waitFor();
      await shot("03-reader-first");
      const next = page.getByRole("button", { name: "Next", exact: true });
      while (await next.isVisible()) await next.click();
      await page.waitForTimeout(400);
      await shot("04-reader-last");
      if (size.endsWithExam) {
        await page.getByRole("radio", { name: "Yes", exact: true }).check();
        await page.getByRole("button", { name: "Submit" }).click();
        await page.getByText("Course complete", { exact: true }).waitFor();
        await page.getByTestId("exam-score").waitFor();
      } else {
        await page.getByRole("button", { name: "Complete course" }).click();
        await page.getByText("Course complete", { exact: true }).waitFor();
      }
      await shot("05-done");

      await page.goto("/");
      await continueAs(page, "admin");
      await shot("06-admin-home");
      await page.getByTestId("admin-course-row").filter({ hasText: "Welcome to Launchpad Works" }).click();
      await page.getByTestId("page-list").waitFor();
      await shot("07-admin-course");
      await page.getByRole("link", { name: 'Edit "Your first month"' }).click();
      await page.getByTestId("rich-text-editor").waitFor();
      await shot("08-admin-page-editor");
      await page.goto("/learn/courses/does-not-exist");
      await shot("09-not-found");
    });
  });
}
