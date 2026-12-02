// The two built-in demo personas. There's no sign-up or password: "logging in" means picking one.
// Safe to import from client components (no server code here).

export type PersonaKey = "admin" | "learner";

export type Persona = {
  key: PersonaKey;
  email: string;
  name: string;
  initials: string;
  role: string;
  home: string;
  blurb: string;
};

export const PERSONAS: Record<PersonaKey, Persona> = {
  admin: {
    key: "admin",
    email: "sam.ortiz@launchpadworks.example",
    name: "Sam Ortiz",
    initials: "SO",
    role: "System Admin",
    home: "/admin",
    blurb: "Creates courses, writes their pages and decides when they go Live.",
  },
  learner: {
    key: "learner",
    email: "maya.thompson@launchpadworks.example",
    name: "Maya Thompson",
    initials: "MT",
    role: "Learner",
    home: "/learn",
    blurb: "A new volunteer working through her onboarding courses.",
  },
};

export const PERSONA_COOKIE = "rl_persona";

export function parsePersonaKey(value: unknown): PersonaKey | null {
  return value === "admin" || value === "learner" ? value : null;
}
