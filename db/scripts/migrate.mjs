// npm run db:migrate — applies any new files in db/migrations, in name order.
import { connect, applyMigrations } from "./lib.mjs";

const sql = connect();
try {
  const run = await applyMigrations(sql);
  console.log(run.length ? `Applied: ${run.join(", ")}` : "No new migrations.");
} finally {
  await sql.end();
}
