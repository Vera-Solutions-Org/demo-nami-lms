// Pure rules about a learner's status in a course. No database, no framework.

export type CourseStatus = "not_started" | "in_progress" | "awaiting_live_session" | "completed";

export interface CourseStatusInput {
  modulesCompleted: number;
  moduleCount: number;
  requiresLiveSession: boolean;
  completedAt: Date | null;
}

export function courseStatus(input: CourseStatusInput): CourseStatus {
  if (input.completedAt) return "completed";
  if (input.modulesCompleted <= 0) return "not_started";
  if (input.modulesCompleted >= input.moduleCount) {
    // Online part done. A course with a live session waits for a coordinator to record completion.
    return input.requiresLiveSession ? "awaiting_live_session" : "completed";
  }
  return "in_progress";
}

/** Courses without a live session complete as soon as every module is done. */
export function completesOnLastModule(input: Omit<CourseStatusInput, "completedAt">): boolean {
  return !input.requiresLiveSession && input.modulesCompleted >= input.moduleCount;
}

export const STATUS_LABEL: Record<CourseStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  awaiting_live_session: "In progress",
  completed: "Completed",
};
