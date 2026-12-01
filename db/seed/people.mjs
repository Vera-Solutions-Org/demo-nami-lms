// Fake people for the seed. Every name is invented; emails use the reserved example.org domain.
// This file stands in for "personal data" in the workshop: Claude is denied from reading it
// (see .claude/settings.json). Nothing here is real.

export const PERSONAS = {
  maya: { full_name: "Maya Thompson", email: "maya.thompson@example.org", role: "learner" },
  dev: { full_name: "Dev Patel", email: "dev.patel@example.org", role: "facilitator" },
  priya: { full_name: "Priya Raman", email: "priya.raman@example.org", role: "coordinator" },
};

export const OTHER_FACILITATORS = [
  { full_name: "Sam Lee", email: "sam.lee@example.org", role: "facilitator" },
  { full_name: "Rosa Alvarez", email: "rosa.alvarez@example.org", role: "facilitator" },
];

export const FIRST_NAMES = [
  "Aaliyah", "Ben", "Carmen", "Darius", "Elena", "Farah", "Gabe", "Hana", "Isaac", "Jasmine",
  "Kofi", "Lena", "Marcus", "Nadia", "Omar", "Paige", "Quinn", "Rafael", "Sofia", "Tariq",
  "Uma", "Victor", "Wendy", "Xavier", "Yara", "Zane", "Aria", "Bilal", "Chloe", "Diego",
  "Esther", "Felix", "Grace", "Hector", "Ivy", "Jamal", "Keisha", "Luis", "Mei", "Nico",
];

export const LAST_NAMES = [
  "Adams", "Brooks", "Chen", "Diaz", "Evans", "Foster", "Garcia", "Hughes", "Ibrahim", "Jones",
  "Kim", "Lopez", "Morgan", "Nguyen", "Ortiz", "Park", "Reed", "Singh", "Turner", "Walker",
];
