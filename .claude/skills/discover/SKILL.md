---
name: discover
description: >
  Discovery for one feature: research the problem in state.md using the interviews,
  the product analytics and competitors, then draft sdd/spec/<feature>/one-pager.md
  where every claim cites its evidence. Use when the team says "run discovery",
  "discover", or asks why a problem is happening before deciding what to build.
user-invocable: true
---

# discover

## 1. Context to load (print these paths first)
- `state.md`: the problem statement and the feature folder name
- `sdd/steering/product-context.md`, `sdd/steering/user-personas.md`
- `sdd/spec/<feature>/interviews/*.md` (list them; don't read them yourself, the subagents do)
- Analytics: through the `analytics` MCP tools only

## 2. Steps
1. Restate the problem statement from `state.md` in one sentence, and the team's current belief if they gave one. Ask up to 3 clarifying questions. Wait for answers.
2. Propose a research plan: which interviews, which metrics, which competitors. Wait for the team to approve or edit it.
3. Start these **three subagents in parallel**, in one message. Give each only what it needs:
   - `interview-researcher`: the interview file paths
   - `analytics-researcher`: show the analytics that support the problem statement
   - `competitor-researcher`: the competitor links in `product-context.md`
4. When all three return, compare their findings with the problem statement. Say plainly where the evidence agrees and where it contradicts it.
5. Write `sdd/spec/<feature>/one-pager.md` from `one-pager-template.md` (in this skill's folder). Every claim ends with a citation: `[I-03]` interview, `[A: metric]` analytics, `[W: link]` web.
6. Run the check (below). Fix anything it flags.
7. Update `state.md`: phase "Discovery (review)", what was done, open questions.

## 3. Checks (print the result)
- `node .claude/skills/discover/scripts/check-citations.mjs sdd/spec/<feature>/one-pager.md` passes: every claim has a citation.
- The one-pager names at least one finding that **contradicts** the problem statement, or says explicitly that none was found.
- No solution is presented as decided. Solution ideas are options, each inspired by a named product.

## Never
- Invent quotes or numbers. If a subagent didn't return it, it doesn't go in.
- Read `.env` or anything under `db/seed/`.
