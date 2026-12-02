import "server-only";
import { connection } from "next/server";
import { sql } from "@/lib/db";

export type Person = { id: number; fullName: string; email: string; role: "admin" | "learner" };

export async function getPersonByEmail(email: string): Promise<Person | null> {
  await connection();
  const [row] = await sql<Person[]>`
    select id, full_name as "fullName", email, role from people where email = ${email}`;
  return row ?? null;
}
