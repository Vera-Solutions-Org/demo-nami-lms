# Architecture

> **Phase:** Build. How Stepladder is put together, and the patterns new code follows.

## Stack
Next.js 16 (App Router, **Cache Components on**) · React 19 · TypeScript · shadcn/ui + Tailwind 4 · Postgres (Railway) via the `postgres` client · Vitest · Playwright (QA). Node 22+. Runs on macOS and Windows.

## Layers
```
app/<area>/page.tsx        Server Component: reads data, renders UI
app/<area>/actions.ts      Server Actions: validate input → lib/data → lib/domain rule → refresh()
lib/data/*.ts              All SQL. One file per area (learner, facilitator, coordinator)
lib/domain/*.ts            Pure business rules, no I/O, unit tested
components/ui|app/         UI components
db/migrations/*.sql        Schema changes, plain SQL
```
Dependencies point down only: `app → lib/data → lib/db`, `app → lib/domain`. `lib/domain` imports nothing from the app.

## Reading data (the pattern)
1. The page calls a `lib/data` function. **That function calls `await connection()` first**, so the query runs per request and never at build time.
2. Every page that reads data has a **`loading.tsx` in its own folder**. With Cache Components, a parent's `loading.tsx` does not cover nested pages.
3. The root layout reads no data.

## Writing data (the pattern)
1. A form posts to a Server Action (`"use server"`).
2. The action **validates every input** (actions are public POST endpoints) and finds the persona id with `personId()`.
3. It calls a `lib/data` write function. Multi-statement writes use `sql.begin()` (one transaction).
4. The write **also inserts the matching `analytics.events` row in the same transaction**.
5. Business decisions (e.g. "is the course now complete?") come from `lib/domain`, not from SQL or the page.
6. The action ends with `refresh()` (from `next/cache`) so the page shows the change.

## Identity
No login. Each area acts as one fixed persona (`lib/personas.ts`): `/learner` = Maya, `/facilitator` = Dev, `/coordinator` = Priya.

## Analytics
Product events go to `analytics.events` (see `schema.md`). The app writes them; the analytics MCP server reads them through a read-only role limited to the `analytics` schema.

## Environments
| | App | Database |
|---|---|---|
| Laptop | `npm run dev` | `db-live` on Railway (public URL in `.env`) |
| Deployed | Railway `web` service | Railway Postgres over the private network |
