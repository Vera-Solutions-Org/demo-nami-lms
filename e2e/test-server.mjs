// Starts everything the browser tests need, with no database install:
//   1. an in-memory Postgres (PGlite) on port 5433,
//   2. a fresh schema + seed (same code as `npm run db:reset`),
//   3. `next dev` on port 3100, as the database's only client, building in `.next-e2e/` so it can run
//      while `npm run dev:local` (which uses `.next/`) is up.
// PGlite accepts one connection at a time, so the app's pool is limited to 1.
// Playwright starts this through `webServer` in playwright.config.ts.
import { spawn } from "node:child_process";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import postgres from "postgres";
import { applyMigrations } from "../db/scripts/lib.mjs";
import { seed } from "../db/seed/seed.mjs";

const DB_PORT = 5433;
const APP_PORT = 3100;
const url = `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres?sslmode=disable`;

const db = await PGlite.create();
const server = new PGLiteSocketServer({ db, port: DB_PORT, host: "127.0.0.1" });
await server.start();

const sql = postgres(url, { max: 1, onnotice: () => {} });
await applyMigrations(sql);
console.log("Seeded:", await seed(sql));
await sql.end();

const next = spawn("npx", ["next", "dev", "--port", String(APP_PORT)], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, DATABASE_URL: url, DB_POOL_MAX: "1", NEXT_DIST_DIR: ".next-e2e" },
});

const stop = async () => {
  next.kill();
  await server.stop();
  await db.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
next.on("exit", stop);
