import "server-only";
import { sql } from "@/lib/db";

/** Looks up a persona's id inside a Server Action (no connection() needed there). */
export async function personId(email: string, role: "learner" | "facilitator" | "coordinator") {
  const [row] = await sql<{ id: number }[]>`select id from people where email = ${email} and role = ${role}`;
  return row?.id ?? null;
}
