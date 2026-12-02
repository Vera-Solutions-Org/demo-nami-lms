import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getPersonByEmail } from "@/lib/data/people";
import { PERSONA_COOKIE, PERSONAS, parsePersonaKey, type Persona, type PersonaKey } from "@/lib/personas";

export type Actor = Persona & { id: number };

/** The persona picked on the landing page, or null. Reads a cookie, so call it under a Suspense boundary. */
export async function currentPersona(): Promise<Persona | null> {
  const key = parsePersonaKey((await cookies()).get(PERSONA_COOKIE)?.value);
  return key ? PERSONAS[key] : null;
}

/**
 * Use at the top of every page and Server Action. Sends anyone without the right persona back to
 * the landing page, and returns the person's database id for writes.
 */
export async function requirePersona(key: PersonaKey): Promise<Actor> {
  const persona = await currentPersona();
  if (persona?.key !== key) redirect("/");
  const person = await getPersonByEmail(persona.email);
  if (!person || person.role !== key) redirect("/");
  return { ...persona, id: person.id };
}
