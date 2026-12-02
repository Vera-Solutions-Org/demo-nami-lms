// Shared helpers for the db scripts. Plain Node, so they run on macOS and Windows.
import postgres from "postgres";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const MIGRATIONS_DIR = path.join(ROOT, "db", "migrations");

export function connect() {
  // Under `railway run -s <database>`, Railway injects the database's variables. Its DATABASE_URL is
  // the private address (only reachable inside Railway), so from a laptop use the public one.
  const url = process.env.DATABASE_PUBLIC_URL || process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set. Copy .env.example to .env (it points at the local database from `npm run dev:local`).");
    process.exit(1);
  }
  return postgres(url, { max: 1, onnotice: () => {} });
}

export async function applyMigrations(sql) {
  await sql`create table if not exists schema_migrations (
    name text primary key,
    applied_at timestamptz not null default now()
  )`;
  const applied = new Set((await sql`select name from schema_migrations`).map((r) => r.name));
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();
  const run = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const text = await readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(text);
      await tx`insert into schema_migrations (name) values (${file})`;
    });
    run.push(file);
  }
  return run;
}
