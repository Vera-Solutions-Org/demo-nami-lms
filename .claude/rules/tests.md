---
paths: ["lib/**/*.test.ts", "e2e/**", "db/seed/**", "test/**"]
purpose: How to write tests and test data here (T1–T6, cited by REVIEW.md)
owner: "@eng-leads"
---
# Tests and test data

Pick the smallest test that can prove the behaviour, and name the AC it proves: `it("AC-3 · …")` (`steering/conventions.md`).
- **Unit test** (Vitest, `lib/domain/*.test.ts`): a pure rule (scoring, validation, "can go live"). No database. Copy `lib/domain/course.test.ts`.
- **Data test** (Vitest, `lib/data/*.test.ts`): a read or write against a real, empty Postgres: once only, Live only, refused when…, one transaction. Each test creates its own people and courses with the helpers at the top of `lib/data/learning.test.ts` (copy them). Runs in about a second with `npm test`; no server, no seed.
- Server Actions and cookies aren't unit- or data-tested: keep actions thin (R4) and put the rule check in the data function, where a data test reaches it (R5).
- Browser tests (Playwright, `e2e/`) run against a fresh in-memory database seeded by `db/seed/seed.mjs`, one at a time, in file order. `screens.spec.ts` relies on `lms.spec.ts` having run first. Specs that write data must skip when `BASE_URL` is set (see the top of `e2e/lms.spec.ts`); only `smoke.spec.ts` may run against a deploy.

**T1.** Test data never does the code's job: if a value is what the code should produce (a score, a status, a count), the test makes the code produce it, not a fixture.
**T2.** Don't mock the function under test, our own domain rules or the database: data tests use a real one. There's nothing at the edges to mock here yet.
**T3.** Don't change or delete an existing test to make a new one pass. If one looks wrong, stop and say why.
**T4.** If a test asserts on a value, the test (or the step before it) sets that value. Don't lean on a seeded value you didn't create in the test.
**T5.** Fake people only: made-up names, `@example.org` emails.
**T6.** A browser test that needs new data creates it through the UI or adds it to the seed with every spec that depends on it updated in the same change.
**T7.** Test both sides of every behaviour: one test for the allowed case, and one for each way it's refused (wrong person, wrong state such as Draft or already done, invalid input). Test each limit on both sides (5 accepted, 6 refused; 500 characters accepted, 501 refused). A refusal test also checks nothing was stored or changed. Why: an AC written only as the happy path passes with one test, and the refusal behind it (only Live courses, only once) goes untested; most of our bugs live in the refusals.
