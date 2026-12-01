// Pure rules for registering a learner for a live session.

export type RegistrationResult =
  | { ok: true }
  | { ok: false; reason: "session_started" | "session_full" | "already_registered" };

export interface RegistrationInput {
  startsAt: Date;
  capacity: number;
  registeredCount: number;
  alreadyRegistered: boolean;
  now: Date;
}

export function checkRegistration(input: RegistrationInput): RegistrationResult {
  if (input.alreadyRegistered) return { ok: false, reason: "already_registered" };
  if (input.startsAt.getTime() <= input.now.getTime()) return { ok: false, reason: "session_started" };
  if (input.registeredCount >= input.capacity) return { ok: false, reason: "session_full" };
  return { ok: true };
}

export const REGISTRATION_MESSAGE: Record<Exclude<RegistrationResult, { ok: true }>["reason"], string> = {
  already_registered: "You're already registered for this session.",
  session_started: "This session has already started.",
  session_full: "This session is full.",
};
