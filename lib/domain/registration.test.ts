import { describe, expect, it } from "vitest";
import { checkRegistration } from "./registration";

const now = new Date("2026-12-03T15:00:00Z");
const tomorrow = new Date("2026-12-04T23:00:00Z");
const base = { startsAt: tomorrow, capacity: 15, registeredCount: 3, alreadyRegistered: false, now };

describe("checkRegistration", () => {
  it("allows a future session with seats left", () => {
    expect(checkRegistration(base)).toEqual({ ok: true });
  });

  it("rejects a session that has started", () => {
    expect(checkRegistration({ ...base, startsAt: now })).toEqual({ ok: false, reason: "session_started" });
  });

  it("rejects a full session", () => {
    expect(checkRegistration({ ...base, registeredCount: 15 })).toEqual({ ok: false, reason: "session_full" });
  });

  it("rejects a second registration, before any other check", () => {
    expect(checkRegistration({ ...base, alreadyRegistered: true, registeredCount: 15 })).toEqual({
      ok: false,
      reason: "already_registered",
    });
  });
});
