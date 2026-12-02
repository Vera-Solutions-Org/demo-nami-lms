// Async logger for the harness (no onFailure: logging must never stop work).
// One metadata line per event in .claude/logs/harness.jsonl: which skill ran, which subagent finished, which
// tool failed, which permission was asked, when context was compacted. Never content, never full commands.
import { logEvent, readInput } from "./lib.mjs";

const input = readInput("log-event", { failClosed: false });
const fields = {};
if (input.tool_name === "Skill") fields.skill = input.tool_input?.skill ?? input.tool_input?.command ?? input.tool_input?.name ?? null;
if (input.agent_type) fields.agent = input.agent_type;
if (input.subagent_type ?? input.tool_input?.subagent_type) fields.agent = input.subagent_type ?? input.tool_input?.subagent_type;
if (input.notification_type) fields.notification = input.notification_type;
if (input.hook_event_name === "PostToolUseFailure") fields.decision = "tool-failed";
if (input.hook_event_name === "PreCompact") fields.trigger = input.trigger ?? null;
if (input.tool_name === "Bash" || input.tool_name === "PowerShell") {
  // The program name only (e.g. "npm", "git"), never its arguments.
  fields.program = String(input.tool_input?.command ?? "").trim().split(/\s+/)[0] || null;
}
logEvent(input, fields);
process.exit(0);
