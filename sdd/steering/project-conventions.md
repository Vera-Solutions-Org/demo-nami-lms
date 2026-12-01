# Project conventions

> **Phase:** Build. The things a new engineer gets wrong in week one.

## Where things go
| You're adding… | Put it in… | Name |
|---|---|---|
| A page | `app/<area>/<route>/page.tsx` + `loading.tsx` next to it | Route folders kebab-case |
| A form action | `app/<area>/actions.ts` | `<verb><Noun>Action` |
| A query or write | `lib/data/<area>.ts` | `get…` for reads, a verb for writes |
| A business rule | `lib/domain/<topic>.ts` + `<topic>.test.ts` | Pure functions |
| A schema change | `db/migrations/NNN_name.sql` + update `sdd/steering/schema.md` | |
| UI used in more than one page | `components/app/` | PascalCase component, kebab-case file |

## Naming
- SQL: `snake_case` tables and columns. TypeScript: `camelCase`; alias columns in SQL (`full_name as "fullName"`).
- Timestamps end in `_at`; booleans read as questions (`requires_live_session`).

## Data and privacy
- All people and data are fictional. Emails use `example.org`.
- Never print, log or copy connection strings. Never read `.env`.

## Git
- Small commits, one purpose each, message in the imperative ("Add attendance to roster").
- `main` is the start state for the workshop. `checkpoint/*` and `reference` branches are made by facilitators.

## Done means
1. The acceptance criteria in the spec pass.
2. `npm test` passes; new rules have tests.
3. `state.md` is updated.
4. No new lint errors (`npm run lint`).
