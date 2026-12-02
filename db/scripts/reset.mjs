// npm run db:reset — DESTRUCTIVE: drops everything, re-applies migrations, re-seeds.
// Use it to return a demo database to the start state.
import { connect, applyMigrations } from "./lib.mjs";
import { seed } from "../seed/seed.mjs";

const sql = connect();
try {
  // The old Stepladder build also had an analytics schema; drop it if it's still there.
  await sql.unsafe("drop schema if exists analytics cascade; drop schema public cascade; create schema public;");
  const run = await applyMigrations(sql);
  console.log(`Applied: ${run.join(", ")}`);
  console.log("Seeded:", await seed(sql));
} finally {
  await sql.end();
}
