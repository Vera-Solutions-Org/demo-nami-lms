---
name: tech-design
description: Writes the tech design for a feature from its one-pager and acceptance criteria. Reads the spec and maps the code in parallel, drafts specs/[feature]/tech-design.md with layers, top risks and questions only a person can answer, runs the format check and a cold-reader test, then stops for approval. Use when someone says "tech design", "design the [feature]", or starts the Build on a feature.
argument-hint: [feature]
disable-model-invocation: true
---
# tech-design

Goal: `specs/$0/tech-design.md` that a tech lead can approve in one read: what changes per layer, the top risks, and every decision only a person can make, with each claim tagged with where it came from. Done when `check-tech-design.mjs $0 --final` passes and the person has approved it or answered its questions.

## Standing rules (all session)
- Design only: no application code, tests or migrations. Why: nothing gets built before a person approves the design.
- Never settle an open spec gap yourself. It becomes a question with options and a recommendation. Why: those are business decisions.
- Cite, don't copy: `AC-n · title` for behaviour, `Rn` for coding rules. Why: each fact has one owner, so copies can't drift.
- Refer to code by path + function or component name. Never line numbers.
- If the steering and the code disagree, the steering is the rule; record the disagreement in the appendix.

## 1. Context (loaded for you)
!`node .claude/scripts/print.mjs specs/$0/one-pager.md specs/$0/acceptance-criteria.md specs/$0/state.md`

!`node .claude/scripts/print.mjs steering/coding-rules.md steering/architecture.md`

If the one-pager or the acceptance criteria printed as MISSING, stop and tell the person which file is needed. (A missing `state.md` is fine: this is the first step.)

## 2. Steps
1. **Research in parallel.** In one message, start `spec-reader` (task: feature `$0`) and `code-explorer` (task: feature `$0`, plus the list of AC IDs and titles above). Why two agents: they read different things at the same time, and you get two short reports you can check instead of thirty files in this session. They run in the background: **wait for both reports before writing anything.**
2. **Write** `specs/$0/tech-design.md` from `${CLAUDE_SKILL_DIR}/template.md`. Use `${CLAUDE_SKILL_DIR}/references/example-tech-design.md` as the one worked example of the format; it's a different feature, so take its shape, not its content.
   - **Questions for you:** every gap and conflict spec-reader returned, each with options and your recommendation with its reason.
   - **What changes:** one row per layer, with a basis tag: `seen` (code-explorer saw it), `assumed`, or `decide: Qn`.
   - **Risks:** the top 3 in the table; the rest under `### More risks` in the appendix with a `+N more risks in the appendix` line. Never drop one.
   - **Not doing:** the spec's out-of-scope items, and anything the explorer found that the spec didn't ask for (bugs in existing code included): "considered, not acting".
   - **Appendix:** an Evidence table (claim → `path → name`) for every `seen` tag, then data shapes, transaction boundaries (which `Rn` they apply), and alternatives considered.
3. **Check** with `node .claude/scripts/check-tech-design.mjs $0`. Fix and rerun until it prints ✓.
4. **Reader test.** Start `doc-reader` on `specs/$0/tech-design.md` with these core questions: What will a user see that's different? What needs my decision before building? What's the riskiest part, and why? What's deliberately not being done? Which layers change, in one line each? For each unclear spot it reports: fix the doc, move it to Questions for you, or reject it with the reason under `### Rejected reader findings` in the appendix. At most 2 rounds; then show what's left. Put the result under the title: `> Reader test: <n>/5 core and <n>/<n> own questions answered from the doc · <n> unclear spots: <n> fixed, <n> moved to Questions, <n> rejected`.
5. **Final check:** `node .claude/scripts/check-tech-design.mjs $0 --final` → ✓.
6. **Write `specs/$0/state.md`** in the format in `steering/conventions.md`: Phase "Tech design drafted", Next "answer the questions, then approve".
7. **Stop for the person.** Show: In short, the Questions for you table, the top risks, and the reader-test line. Ask them to answer each question and approve or change the design.
8. **On their answers:** update the doc (add `## Changed since v<n>`, bump the version in the status line), rerun the check with `--final`, and set `state.md` to Phase "Tech design approved" with who approved and the date. Then suggest `/plan-tasks $0`.

## Gotchas
- A design written before both subagent reports arrive misses half the picture. Wait for both.
- code-explorer will find real bugs in code the spec doesn't touch (the steering names one, in `deletePage`). Put them under Not doing; don't fix them here or slip them into the design. Why: scope creep is how a reviewable change becomes an unreviewable one.
- "In short" is for a non-engineer: 3–5 plain lines, no code names.
- A `seen` tag needs a path and a name the check can find in the file. If you can't point to it, it's `assumed`.

## Never
- Write or change code, tests or migrations in this skill. Why: the design isn't approved yet.
- Answer a question in Questions for you on the person's behalf. Why: they own the decision; you own the recommendation.
