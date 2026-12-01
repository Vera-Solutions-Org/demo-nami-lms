import { describe, expect, it } from "vitest";
import { completesOnLastModule, courseStatus, STATUS_LABEL } from "./course-status";

const base = { moduleCount: 4, requiresLiveSession: true, completedAt: null };

describe("courseStatus", () => {
  it("is not started with no modules done", () => {
    expect(courseStatus({ ...base, modulesCompleted: 0 })).toBe("not_started");
  });

  it("is in progress part way through", () => {
    expect(courseStatus({ ...base, modulesCompleted: 2 })).toBe("in_progress");
  });

  it("waits for the live session when all modules are done", () => {
    expect(courseStatus({ ...base, modulesCompleted: 4 })).toBe("awaiting_live_session");
  });

  it("is completed once a completion date is recorded", () => {
    expect(courseStatus({ ...base, modulesCompleted: 4, completedAt: new Date() })).toBe("completed");
  });

  it("is completed after the last module when the course has no live session", () => {
    expect(courseStatus({ ...base, requiresLiveSession: false, modulesCompleted: 4 })).toBe("completed");
  });

  it("shows learners 'In progress' while they wait for the live session", () => {
    expect(STATUS_LABEL.awaiting_live_session).toBe("In progress");
  });
});

describe("completesOnLastModule", () => {
  it("completes a course without a live session", () => {
    expect(completesOnLastModule({ moduleCount: 3, modulesCompleted: 3, requiresLiveSession: false })).toBe(true);
  });

  it("does not complete a course that needs a live session", () => {
    expect(completesOnLastModule({ moduleCount: 4, modulesCompleted: 4, requiresLiveSession: true })).toBe(false);
  });

  it("does not complete before the last module", () => {
    expect(completesOnLastModule({ moduleCount: 3, modulesCompleted: 2, requiresLiveSession: false })).toBe(false);
  });
});
