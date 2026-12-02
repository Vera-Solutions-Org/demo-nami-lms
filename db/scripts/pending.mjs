// npm run db:pending — READ-ONLY: which migrations in db/migrations this database hasn't run yet.
// Locally it reads .env (the dev:local database). Under `railway run -s db-live -- npm run db:pending` it reads the
// Railway database instead (Railway's variables win over .env). /deploy-demo runs it before migrating production.
// Exit code 2: the database has run a migration this branch doesn't have, so it's ahead of the code. Stop there.
import { readdir } from "node:fs/promises";
import { MIGRATIONS_DIR, connect } from "./lib.mjs";

// Say which database this is without printing the address or password (the screen may be projected).
function describe(url) {
  try {
    const host = new URL(url).hostname;
    if (host === "127.0.0.1" || host === "localhost") return `local (${host})`;
    return `remote (*.${host.split(".").slice(-2).join(".")})`;
  } catch {
    return "unknown";
  }
}

const sql = connect();
try {
  const applied = await sql.begin("read only", async (tx) => {
    const [{ tracked }] = await tx`select to_regclass('public.schema_migrations') is not null as tracked`;
    return tracked ? (await tx`select name from schema_migrations order by name`).map((r) => r.name) : [];
  });
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();
  const pending = files.filter((f) => !applied.includes(f));
  const ahead = applied.filter((f) => !files.includes(f));

  console.log(`Database: ${describe(process.env.DATABASE_PUBLIC_URL || process.env.DATABASE_URL || "")}`);
  console.log(`Applied (${applied.length}): ${applied.join(", ") || "none"}`);
  console.log(pending.length ? `Pending (${pending.length}): ${pending.join(", ")}` : "Pending: none");
  if (ahead.length) {
    console.log(`Not in this branch (${ahead.length}): ${ahead.join(", ")}. The database is ahead of the code: stop.`);
    process.exitCode = 2;
  }
} finally {
  await sql.end();
}
