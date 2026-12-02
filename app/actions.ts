"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PERSONA_COOKIE, PERSONAS, parsePersonaKey } from "@/lib/personas";

/** "Logs in" as one of the two demo personas. */
export async function choosePersona(formData: FormData) {
  const key = parsePersonaKey(formData.get("persona"));
  if (!key) redirect("/");
  (await cookies()).set(PERSONA_COOKIE, key, { httpOnly: true, sameSite: "lax", path: "/" });
  redirect(PERSONAS[key].home);
}

export async function switchPersona() {
  (await cookies()).delete(PERSONA_COOKIE);
  redirect("/");
}
