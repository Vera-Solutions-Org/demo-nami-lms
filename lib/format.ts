// Dates are stored as timestamptz and shown in the organisation's time zone.
export const TIME_ZONE = "America/New_York";

export function formatDate(d: Date): string {
  return d.toLocaleDateString("en-US", { timeZone: TIME_ZONE, month: "short", day: "numeric", year: "numeric" });
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}
