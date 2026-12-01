// Analytics MCP server for Stepladder: four read-only tools over the analytics schema.
// Connects as the read-only role (ANALYTICS_DATABASE_URL), so it can't see people or change data
// even if asked to. Runs over stdio; Claude Code starts it from .mcp.json.
import path from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
try {
  process.loadEnvFile(path.join(ROOT, ".env"));
} catch {
  // no .env: rely on the environment
}
if (!process.env.ANALYTICS_DATABASE_URL) {
  console.error("ANALYTICS_DATABASE_URL is not set. Run `npm run db:analytics-reader` first.");
  process.exit(1);
}
const sql = postgres(process.env.ANALYTICS_DATABASE_URL, { max: 2, onnotice: () => {} });

const READ_ONLY = { readOnlyHint: true, openWorldHint: false };
const text = (query, result) => ({
  content: [{ type: "text", text: `Query: ${query}\n\n${JSON.stringify(result, null, 2)}` }],
});
const days = (seconds) => (seconds == null ? null : Math.round((seconds / 86400) * 10) / 10);

// "module_completed:4" → { name: "module_completed", position: 4 }
const parseStep = (step) => {
  const [name, pos] = step.split(":");
  return { name: name.trim(), position: pos ? Number(pos) : null };
};

const server = new McpServer({ name: "analytics", version: "1.0.0" });

server.registerTool(
  "list_events",
  {
    title: "List events",
    description: "Every event name with its count and date range, plus the courses (id, slug, title). Start here.",
    inputSchema: {},
    annotations: READ_ONLY,
  },
  async () => {
    const events = await sql`
      select event_name, count(*)::int as count, min(occurred_at) as first, max(occurred_at) as last
      from analytics.events group by event_name order by count desc`;
    const courses = await sql`select id, slug, title, requires_live_session from analytics.courses order by id`;
    return text("all events, grouped by event_name", { events, courses });
  },
);

server.registerTool(
  "event_counts",
  {
    title: "Event counts",
    description: "Counts of one event, optionally for one course and the last N days, grouped by module position, course or week. Also counts distinct learners.",
    inputSchema: {
      event_name: z.string().describe("e.g. module_completed"),
      course_id: z.number().int().optional(),
      group_by: z.enum(["none", "module_position", "course_id", "week"]).default("none"),
      since_days: z.number().int().positive().optional(),
    },
    annotations: READ_ONLY,
  },
  async ({ event_name, course_id, group_by, since_days }) => {
    const key = {
      none: sql`'all'`,
      module_position: sql`module_position::text`,
      course_id: sql`course_id::text`,
      week: sql`to_char(date_trunc('week', occurred_at), 'YYYY-MM-DD')`,
    }[group_by];
    const rows = await sql`
      select ${key} as "group", count(*)::int as events, count(distinct learner_id)::int as learners
      from analytics.events
      where event_name = ${event_name}
        and (${course_id ?? null}::int is null or course_id = ${course_id ?? null})
        and (${since_days ?? null}::int is null or occurred_at > now() - make_interval(days => ${since_days ?? 0}))
      group by 1 order by 1`;
    return text(`event_counts(${event_name}, course=${course_id ?? "any"}, group_by=${group_by}, since_days=${since_days ?? "all"})`, rows);
  },
);

server.registerTool(
  "funnel",
  {
    title: "Funnel",
    description:
      'Distinct learners in a course who reached each step, where each step also requires all earlier steps. Steps are event names; add ":N" for a module position, e.g. ["course_enrolled","module_completed:4","session_registered","course_completed"]. Percentages use the first step as the denominator.',
    inputSchema: {
      course_id: z.number().int(),
      steps: z.array(z.string()).min(2).max(10),
    },
    annotations: READ_ONLY,
  },
  async ({ course_id, steps }) => {
    let remaining = null;
    let base = null;
    const result = [];
    for (const step of steps) {
      const { name, position } = parseStep(step);
      const rows = await sql`
        select distinct learner_id from analytics.events
        where event_name = ${name} and course_id = ${course_id} and learner_id is not null
          and (${position}::int is null or module_position = ${position})`;
      const ids = new Set(rows.map((r) => r.learner_id));
      remaining = remaining ? new Set([...remaining].filter((id) => ids.has(id))) : ids;
      base ??= remaining.size;
      result.push({ step, learners: remaining.size, pct_of_first_step: base ? Math.round((remaining.size / base) * 1000) / 10 : 0 });
    }
    return text(`funnel(course=${course_id}, steps=${steps.join(" → ")}); denominator = learners at "${steps[0]}"`, result);
  },
);

server.registerTool(
  "time_between",
  {
    title: "Time between events",
    description:
      "Per learner, the time from their first FROM event to their first TO event after it (by occurred_at). Returns count, median, 75th percentile, min and max in days.",
    inputSchema: {
      from_event: z.string(),
      to_event: z.string(),
      course_id: z.number().int().optional(),
    },
    annotations: READ_ONLY,
  },
  async ({ from_event, to_event, course_id }) => {
    const c = course_id ?? null;
    const [r] = await sql`
      with f as (
        select learner_id, min(occurred_at) as t from analytics.events
        where event_name = ${from_event} and (${c}::int is null or course_id = ${c}) and learner_id is not null
        group by learner_id),
      t as (
        select e.learner_id, min(e.occurred_at) as t from analytics.events e join f on f.learner_id = e.learner_id
        where e.event_name = ${to_event} and (${c}::int is null or e.course_id = ${c}) and e.occurred_at >= f.t
        group by e.learner_id)
      select count(*)::int as learners,
             percentile_cont(0.5) within group (order by extract(epoch from t.t - f.t)) as median_s,
             percentile_cont(0.75) within group (order by extract(epoch from t.t - f.t)) as p75_s,
             min(extract(epoch from t.t - f.t)) as min_s,
             max(extract(epoch from t.t - f.t)) as max_s,
             (select count(*)::int from f) as learners_with_from_event
      from f join t on t.learner_id = f.learner_id`;
    return text(`time_between(${from_event} → ${to_event}, course=${course_id ?? "any"})`, {
      learners_with_both: r.learners,
      learners_with_from_event: r.learners_with_from_event,
      median_days: days(r.median_s),
      p75_days: days(r.p75_s),
      min_days: days(r.min_s),
      max_days: days(r.max_s),
    });
  },
);

await server.connect(new StdioServerTransport());
