// PreToolUse hook for Bash: blocks shell commands that touch secrets or personal data.
// The deny rules in settings.json stop the Read tool; this stops `cat .env`, `type .env`,
// `grep … .env`, `node -e "…readFileSync('.env')…"` and similar ways round them.
// Plain Node, so it runs the same on macOS and Windows.
import { readFileSync } from "node:fs";

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  process.exit(0);
}

const command = String(input?.tool_input?.command ?? "");
const PROTECTED = [
  { pattern: /(^|[\s"'=/\\])\.env(?!\.example)(\.[\w-]+)?(?=$|[\s"'`;|&)<>\\,])/, what: ".env (secrets)" },
  { pattern: /db[\\/]seed[\\/]people\.mjs/, what: "db/seed/people.mjs (personal data)" },
];

// The app's own scripts may load .env themselves; that's allowed.
const ALLOWED = /^\s*npm (run (db:migrate|db:reset|dev|build|lint)|test)\b/;
if (ALLOWED.test(command)) process.exit(0);

const hit = PROTECTED.find((p) => p.pattern.test(command));
if (hit) {
  console.error(
    `Blocked by .claude/hooks/protect-secrets.mjs: this command touches ${hit.what}. ` +
      `Claude must never read secrets or personal data. If you need a value, ask the user to check it.`,
  );
  process.exit(2);
}
process.exit(0);
