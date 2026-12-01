# demo-nami-lms: Stepladder

Demo repo for NAMI's on-site AIDLC training (3 Dec 2026). **Demo only:** Launchpad Works, Stepladder and every person in the data are fictional. No real or NAMI data.

Stepladder is a small LMS. Learners take online modules and a live workshop; facilitators run workshops; a coordinator records completions. In the workshop, we take one feature from Discovery to QA with Claude Code.

## Run it

Needs Node 22.12+ and a Postgres database (we use Railway).

```bash
npm install
cp .env.example .env      # then set DATABASE_URL to your own Postgres
npm run db:reset          # DESTRUCTIVE: creates tables and fake seed data
npm run dev               # http://localhost:3000
npm test                  # unit tests (lib/), no database needed
```

## Where things live

| Path | What |
|---|---|
| `app/` | Pages and Server Actions (Next.js App Router) |
| `lib/domain/` | Pure business rules + unit tests |
| `lib/data/` | All database access (SQL) |
| `components/ui/` | shadcn/ui components |
| `db/migrations/` | Schema, plain SQL, applied in name order |
| `db/seed/` | Fictional seed data and the story it tells |
| `sdd/steering/` | Stable context for Claude: product, design, architecture, testing |
| `sdd/spec/` | One folder per feature, filled phase by phase |

More (CLAUDE.md, skills, settings and hooks) is being added.
