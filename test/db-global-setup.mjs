// Vitest global setup for data-layer tests (lib/data/**/*.test.ts): a fresh in-memory Postgres (PGlite) on
// port 5435 with the migrations applied and NO seed, so every test builds the data it needs (T4).
// Plain Node, no install: the same PGlite the browser tests use.
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import postgres from "postgres";
import { applyMigrations } from "../db/scripts/lib.mjs";

export const DATA_TEST_DB_URL = "postgresql://postgres:postgres@127.0.0.1:5435/postgres?sslmode=disable";

export default async function setup() {
  const db = await PGlite.create();
  const server = new PGLiteSocketServer({ db, port: 5435, host: "127.0.0.1", maxConnections: 4 });
  await server.start();
  const sql = postgres(DATA_TEST_DB_URL, { max: 1, onnotice: () => {} });
  await applyMigrations(sql);
  await sql.end();
  return async () => {
    await server.stop();
    await db.close();
  };
}
