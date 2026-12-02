---
paths: ["db/**", "lib/data/**", "lib/db.ts"]
purpose: Migrations, seed and database scripts
owner: "@eng-leads"
---
# Database

- A schema change is the next numbered file in `db/migrations/` (R12). Plain SQL; each file runs once, in its own transaction, recorded in `schema_migrations` (`applyMigrations` in `db/scripts/lib.mjs`). Editing a committed migration is blocked by a hook.
- Constraints that must always hold go in the migration (`unique`, `check`, `references … on delete …`), not only in code (R9).
- After writing a migration, say in two lines what it changes and whether it can be undone, then run `npm run db:migrate`: the permission prompt is the person's yes (an ask rule in settings.json). It reaches the local database from `npm run dev:local`; if that isn't running, start it.
- `npm run db:pending` lists the migrations a database hasn't run (read-only). The Railway databases are changed only by `/deploy-demo`, never by hand.
- The browser tests build their own database from the migrations and the seed, so a new migration is tested by `npm run test:e2e` with no extra step.
- `db/seed/seed.mjs` is deterministic and fictional. The browser tests assert on its exact courses: change both together.
- Postgres here is PGlite locally (one query at a time, several connections queued) and Postgres 18 on Railway. Use plain Postgres SQL; no extensions.
- Update `steering/schema.md` with the meaning of any new table or column, in the same change (R12).
