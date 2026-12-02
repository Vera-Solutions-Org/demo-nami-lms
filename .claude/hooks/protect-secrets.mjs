// PreToolUse (Bash|PowerShell): block shell commands that name a .env file. It also understands PreSkillShellCommand
// input, but settings.json doesn't wire that event: it needs Claude Code 2.1.332, and older versions refuse to start.
// A seatbelt for honest mistakes, not a lock: a script that opens the file itself gets past any text check.
// The real protection is the Read deny rules in settings.json and keeping real secrets off the laptop.
import { block, readInput } from "./lib.mjs";

const input = readInput("protect-secrets");
const command = String(input.tool_input?.command ?? input.command ?? "");

// .env, .env.local, .env.railway … but not .env.example (a template with no secrets).
const ENV_FILE = /(^|[\s"'=<>|&;(/\\])\.env(\.(?!example\b)[\w-]+)?(?=$|[\s"'<>|&;)])/;
if (ENV_FILE.test(command)) {
  block(
    input,
    "hook:protect-secrets",
    "Blocked by .claude/hooks/protect-secrets.mjs: this command names a .env file, which can hold real connection strings. " +
      "Don't read or print it. If you need a setting, ask the person.",
  );
}
process.exit(0);
