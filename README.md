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
npm run db:analytics-reader   # read-only role for the analytics MCP server; writes its URL to .env
```

Deploys go through the Railway CLI only: `railway up -s web --ci -m "<what changed>"`.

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

| `CLAUDE.md`, `state.md` | Entry point and current state for Claude |
| `.claude/skills/` | Phase skills: discover, design-screens, plan-build, build-feature |
| `.claude/agents/` | Subagents with least-privilege tool lists |
| `.claude/settings.json`, `.claude/hooks/` | Deny/ask rules, Stop hook (tests), secrets guard |
| `mcp/analytics/`, `.mcp.json` | Read-only analytics MCP server |
