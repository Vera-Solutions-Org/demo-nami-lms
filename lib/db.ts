import "server-only";
import postgres from "postgres";

// One Postgres client per server process. In dev, reuse it across hot reloads.
const globalForDb = globalThis as unknown as { sql?: postgres.Sql };

// postgres() does not connect until the first query, so a missing URL only fails when data is read.
function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) console.warn("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  return postgres(url ?? "", { max: 5 });
}

export const sql = globalForDb.sql ?? createClient();
if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;
