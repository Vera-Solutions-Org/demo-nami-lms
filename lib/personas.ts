// Stepladder has no login. Each area of the app acts as one fixed demo persona.
export const PERSONA_EMAIL = {
  learner: "maya.thompson@example.org",
  facilitator: "dev.patel@example.org",
  coordinator: "priya.raman@example.org",
} as const;

export const PERSONAS = [
  { href: "/learner", name: "Maya", role: "Learner", blurb: "Taking Interview Ready to get an employer referral." },
  { href: "/facilitator", name: "Dev", role: "Volunteer facilitator", blurb: "Runs evening mock-interview workshops." },
  { href: "/coordinator", name: "Priya", role: "Program coordinator", blurb: "Records completions and reports to funders." },
] as const;

export const TIME_ZONE = "America/New_York";

export function formatDateTime(d: Date): string {
  return d.toLocaleString("en-US", { timeZone: TIME_ZONE, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString("en-US", { timeZone: TIME_ZONE, month: "short", day: "numeric", year: "numeric" });
}
