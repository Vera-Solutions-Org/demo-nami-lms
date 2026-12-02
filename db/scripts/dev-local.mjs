// npm run dev:local: the app on your laptop with its own database, no install, no shared data.
//   1. a Postgres (PGlite) on port 5434, saved to .data/pglite (git-ignored), so data survives restarts,
//   2. applies new migrations; seeds only when the database is empty,
//   3. `next dev` on port 3000, pointed at it.
// While this runs, `npm run db:migrate` and `npm run db:reset` in another terminal reach the same database
// (they read DATABASE_URL from .env; see .env.example). Railway is only for the deployed demo.
// Stop with Ctrl+C. To start again from the seed: `npm run db:reset` (or delete .data/).
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import postgres from "postgres";
import { ROOT, applyMigrations } from "./lib.mjs";
import { seed } from "../seed/seed.mjs";

const DB_PORT = 5434;
const APP_PORT = 3000;
const url = `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres?sslmode=disable`;

const dataDir = path.join(ROOT, ".data", "pglite");
await mkdir(path.dirname(dataDir), { recursive: true }); // PGlite creates only the last folder
const db = await PGlite.create(dataDir);
// PGlite runs one query at a time; the server queues queries from several connections (app + scripts).
const server = new PGLiteSocketServer({ db, port: DB_PORT, host: "127.0.0.1", maxConnections: 4 });
await server.start();

const sql = postgres(url, { max: 1, onnotice: () => {} });
const run = await applyMigrations(sql);
if (run.length) console.log(`Applied: ${run.join(", ")}`);
const [{ people }] = await sql`select count(*)::int as people from people`;
if (people === 0) console.log("Seeded:", await seed(sql));
await sql.end();

console.log(`Local database: ${url}`);
const next = spawn("npx", ["next", "dev", "--port", String(APP_PORT)], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, DATABASE_URL: url, DB_POOL_MAX: "1" },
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
