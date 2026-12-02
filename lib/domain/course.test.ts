import { describe, expect, it } from "vitest";
import { canGoLive, pageNav, parseStatus, slugify } from "./course";

describe("canGoLive", () => {
  it("needs at least one page", () => {
    expect(canGoLive({ pageCount: 0, questionCount: 1 })).toEqual({ ok: false, reason: "Add at least one page before setting the course Live." });
    expect(canGoLive({ pageCount: 1, questionCount: 1 })).toEqual({ ok: true });
  });

  it("AC-4 · refuses a course with pages but no exam, with the exam reason", () => {
    expect(canGoLive({ pageCount: 2, questionCount: 0 })).toEqual({
      ok: false,
      reason: "Add an exam before setting the course Live.",
    });
  });

  it("AC-4 · checks pages first, so a course with no pages and no exam gets the pages reason", () => {
    expect(canGoLive({ pageCount: 0, questionCount: 0 })).toEqual({
      ok: false,
      reason: "Add at least one page before setting the course Live.",
    });
  });
});

describe("parseStatus", () => {
  it("accepts only draft and live", () => {
    expect(parseStatus("draft")).toBe("draft");
    expect(parseStatus("live")).toBe("live");
    expect(parseStatus("archived")).toBeNull();
    expect(parseStatus(undefined)).toBeNull();
  });
});

describe("slugify", () => {
  it("makes a lowercase, dash-separated slug", () => {
    expect(slugify("  Volunteer Safety: Essentials! ")).toBe("volunteer-safety-essentials");
  });

  it("drops accents and keeps digits", () => {
    expect(slugify("Café 101")).toBe("cafe-101");
  });

  it("falls back to 'course' when nothing is left", () => {
    expect(slugify("!!!")).toBe("course");
  });
});

describe("pageNav", () => {
  it("describes a middle page", () => {
    expect(pageNav(2, 4)).toEqual({ current: 2, total: 4, prev: 1, next: 3, isFirst: false, isLast: false, percent: 50 });
  });

  it("has no previous on the first page and no next on the last", () => {
    expect(pageNav(1, 3)).toMatchObject({ prev: null, next: 2, isFirst: true, isLast: false });
    expect(pageNav(3, 3)).toMatchObject({ prev: 2, next: null, isFirst: false, isLast: true, percent: 100 });
  });

  it("returns null for a page that doesn't exist", () => {
    expect(pageNav(0, 3)).toBeNull();
    expect(pageNav(4, 3)).toBeNull();
    expect(pageNav(1.5, 3)).toBeNull();
    expect(pageNav(1, 0)).toBeNull();
  });
});
