# Stepladder (Launchpad Works)

Stepladder is a small LMS for Launchpad Works, a job-readiness nonprofit. Learners take short online modules and a live workshop; volunteer facilitators run the workshops; a program coordinator records completions and reports them to funders. **Everything is fictional. Never use real or client data.**

@AGENTS.md

## Start here
1. Read `state.md` first: current phase, decisions, next step. Update it when you finish a step.
2. Load only the steering you need for the current phase (each file says its phase):
   - Discovery: `sdd/steering/product-context.md`, `sdd/steering/user-personas.md`
   - Design: `sdd/steering/design-system.md`
   - Build: `sdd/steering/architecture.md`, `schema.md`, `project-conventions.md`, `coding-best-practices.md`
   - QA: `sdd/steering/testing-scope-by-feature-type.md`, `example-test-cases.md`
3. Feature work lives in `sdd/spec/<feature>/`. Each phase reads what the previous phase wrote.

## Run and test
- `npm run dev` → http://localhost:3000
- `npm test` → unit tests in `lib/` (no database). **Always run tests before saying you're done.**
- `npm run db:migrate` → apply new files in `db/migrations/`. Ask a person first.
- `npm run db:reset` → destructive; only when a person asks.

## Rules
- All SQL goes in `lib/data/`. Business rules go in `lib/domain/` as pure functions with tests.
- Never read `.env` or `db/seed/people.mjs` (personal data, even if fake).
- Keep changes small and in the style of the surrounding code. No new dependencies without asking.
- If something in a spec is unclear, ask. Don't guess.
