import { describe, expect, it } from "vitest";
import { nextModulePosition, progressPercent } from "./progress";

describe("progressPercent", () => {
  it("rounds to a whole percent", () => {
    expect(progressPercent(1, 3)).toBe(33);
  });

  it("is 100 when every module is done", () => {
    expect(progressPercent(4, 4)).toBe(100);
  });

  it("never goes above 100", () => {
    expect(progressPercent(5, 4)).toBe(100);
  });

  it("is 0 for a course with no modules", () => {
    expect(progressPercent(0, 0)).toBe(0);
  });
});

describe("nextModulePosition", () => {
  it("starts at module 1", () => {
    expect(nextModulePosition([], 4)).toBe(1);
  });

  it("returns the first gap, even if a later module is done", () => {
    expect(nextModulePosition([1, 3], 4)).toBe(2);
  });

  it("returns null when everything is done", () => {
    expect(nextModulePosition([1, 2, 3, 4], 4)).toBeNull();
  });
});
