# Coding best practices

> **Phase:** Build. Also used by the reviewer subagent to critique a diff.

## Rules
1. **Business rules live in `lib/domain` and are tested.** Pages and SQL don't decide things like "is this course complete?"
2. **Write the failing test first** for every new rule, then the code.
3. **Validate every Server Action input.** Numbers: `Number.isInteger` and `> 0`. Slugs: `/^[a-z0-9-]+$/`. Ignore bad input, don't throw.
4. **Check the actor owns the record** (e.g. a facilitator can only change their own session's roster).
5. **One transaction per user action** (`sql.begin`), including its analytics event.
6. **Make writes idempotent** where a double-click is likely (`on conflict do nothing`, `where … is null`).
7. **Parameterise SQL** with the `sql` tagged template. Never build SQL with string concatenation.
8. **Keep the diff small.** Change only what the task needs; follow the surrounding style.
9. **No new dependencies** without asking.

## Gotchas (learned the hard way)
- **Every page that reads data needs its own `loading.tsx`.** A parent's `loading.tsx` doesn't cover nested pages under Cache Components; you'll see "encountered uncached data during prerendering".
- **Call `await connection()` at the top of every read in `lib/data`.** Otherwise Next.js may try to run the query at build time.
- **Don't read data in a layout.** It blocks navigation.
- **`params` is a Promise** in pages: `const { id } = await params`.
- **After a write, call `refresh()`** in the action, or the page shows stale data.
- **Dates:** store `timestamptz`; display with `formatDateTime()` / `formatDate()` from `lib/personas.ts` (America/New_York).
- **`AGENTS.md` is rewritten by `next dev`.** Commit it as-is.
