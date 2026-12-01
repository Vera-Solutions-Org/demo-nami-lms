// npm run db:analytics-reader — creates (or rotates) the read-only role the analytics MCP server uses,
// then writes ANALYTICS_DATABASE_URL into .env. It never prints the password or the URL.
//
// The role can:   SELECT on the analytics schema (events + the courses view). Nothing else.
// The role can't: read public.* (people, enrollments…), write anything, or create objects.
import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { connect, ROOT, ANALYTICS_ROLE, grantAnalyticsReader } from "./lib.mjs";

const sql = connect();
try {
  const password = randomBytes(24).toString("base64url");
  const [exists] = await sql`select 1 from pg_roles where rolname = ${ANALYTICS_ROLE}`;
  const verb = exists ? "alter" : "create";
  // Role names and passwords can't be bound as parameters in CREATE/ALTER ROLE.
  await sql.unsafe(`${verb} role ${ANALYTICS_ROLE} with login password '${password}' nosuperuser nocreatedb nocreaterole`);
  await sql.unsafe(`alter role ${ANALYTICS_ROLE} set default_transaction_read_only = on`);
  await sql.unsafe(`alter role ${ANALYTICS_ROLE} set statement_timeout = '15s'`);
  const [{ db }] = await sql`select current_database() as db`;
  await sql.unsafe(`revoke all on database "${db}" from ${ANALYTICS_ROLE}; grant connect on database "${db}" to ${ANALYTICS_ROLE};`);
  await grantAnalyticsReader(sql);

  const url = new URL(process.env.DATABASE_URL);
  url.username = ANALYTICS_ROLE;
  url.password = password;

  const envPath = path.join(ROOT, ".env");
  const env = await readFile(envPath, "utf8");
  const line = `ANALYTICS_DATABASE_URL=${url.toString()}`;
  const next = /^ANALYTICS_DATABASE_URL=.*$/m.test(env)
    ? env.replace(/^ANALYTICS_DATABASE_URL=.*$/m, line)
    : `${env.trimEnd()}\n${line}\n`;
  await writeFile(envPath, next);

  console.log(`${exists ? "Rotated" : "Created"} role ${ANALYTICS_ROLE} (read-only, analytics schema only).`);
  console.log("Wrote ANALYTICS_DATABASE_URL to .env (value not shown).");
} finally {
  await sql.end();
}
