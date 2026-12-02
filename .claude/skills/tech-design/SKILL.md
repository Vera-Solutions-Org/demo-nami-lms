---
name: tech-design
description: Writes the tech design for a feature from its one-pager and acceptance criteria. Reads the spec and maps the code in parallel, drafts specs/[feature]/tech-design.md with an approver view (business and technical questions, major changes, spikes, top risks) and a builder view (appendix), runs the format check, a cold-reader test and a claim check against the code, then stops for approval. Use when someone says "tech design", "design the [feature]", or starts the Build on a feature.
argument-hint: [feature]
disable-model-invocation: true
---
# tech-design

Goal: `specs/$0/tech-design.md`, one document with two layers. The **approver view** (everything above the appendix) lets a senior engineer approve in about 5 minutes: what needs deciding, what changes in a big way, what must be tried first, the top risks. The **builder view** (the appendix) holds every routine decision and its evidence for Claude and the developer. Every claim is tagged with where it came from and checked against the code. Done when `check-tech-design.mjs $0 --final` passes and the person has answered the questions and approved.

## Standing rules (all session)
- Design only: no application code, tests or migrations. Why: nothing gets built before a person approves the design.
- **Never settle an open decision silently. Route each one by this test** (Why: the approver reads only the top, so what goes there decides what gets reviewed):
  - **Business question** (Decisions needed → Business questions): it changes what a user can do or see (including whether a new rule should limit something people can already do, even when you recommend keeping today's behaviour), what's stored about them or what happens to existing data, who may see what, or a calculation (rounding, dates, counts). Options and a recommendation.
  - **Technical question** (Decisions needed → Technical questions): there are real alternatives **and** it's hard to reverse (schema shape, existing data), crosses an agreed rule (needs an `Rn` exception), adds a dependency or service, affects security or performance, or departs from a pattern in `architecture.md`. Options with their trade-offs and a recommendation.
  - **Major change** (Major changes): no choice to make, but the approver must know it: a new or changed table, existing data touched, a changed rule, an existing behaviour changed, a new route or permission, a new dependency. Say whether it can be undone.
  - **Routine decision** (appendix → Technical decisions): follows an existing pattern and is easy to change later (how to structure code, which tests change, error message wording). Decide it and give the reason.
  - **Minor gap** (Assumptions: check these): wording, layout, an easy-to-change default no AC or rule touches, with "If wrong, …".
  - Unsure between routine and a technical question: if it's hard to reverse, it's a question. Aim for 5 or fewer of each kind of question. Why: ten questions bury the three that matter.
- A technical fact that reading the code can't settle (does a library or database feature behave the way the design needs?) is a **spike** for the developer, not a guess: say how to try it, what you expect and what each outcome changes. Don't run it. Why: design only; the developer runs it and writes the result back.
- Cite, don't copy: `AC-n · title` for behaviour, `Rn` for coding rules. Why: each fact has one owner, so copies can't drift.
- Refer to code by path + function or component name. Never line numbers. Why: they go stale with the next edit.
- If the steering and the code disagree, the steering is the rule; record the disagreement under Technical decisions. Why: the steering is what the team agreed and code can drift; recording it lets a person fix one or the other.

## 1. Context (loaded for you)
!`node .claude/scripts/print.mjs specs/$0/one-pager.md specs/$0/acceptance-criteria.md specs/$0/state.md`

!`node .claude/scripts/print.mjs steering/coding-rules.md steering/architecture.md`

If the one-pager or the acceptance criteria printed as MISSING, stop and tell the person which file is needed. (A missing `state.md` is fine: this is the first step.)

## 2. Steps
1. **Research in parallel.** In one message, start `functional-analyst` (task: feature `$0`) and `code-explorer` (task: feature `$0`, plus the list of AC IDs and titles above). Why two agents: they read different things at the same time, and you get two short reports you can check instead of thirty files in this session. They run in the background: **wait for both reports before writing anything.**
2. **Write** `specs/$0/tech-design.md` from `${CLAUDE_SKILL_DIR}/template.md`. Use `${CLAUDE_SKILL_DIR}/references/example-tech-design.md` as the one worked example of the format; it's a different feature, so take its shape, not its content.
   - Route every conflict and gap functional-analyst returned, and every choice you make, by the standing rule. Nothing is dropped: it lands in a question, Major changes, Technical decisions or Assumptions.
   - **What changes:** one row per layer, with a basis tag: `seen` (code-explorer saw it), `assumed`, or `decide: Qn` / `decide: TQn`.
   - **Spikes needed:** a row per spike, or "None needed."
   - **Risks:** the top 3 in the table; the rest under `### More risks` in the appendix with a `+N more risks in the appendix` line. Never drop one.
   - **Not doing:** the spec's out-of-scope items, and anything the explorer found that the spec didn't ask for (bugs in existing code included): "considered, not acting".
   - **Appendix:** Technical decisions, How each AC is met, and an Evidence row for every `seen` tag.
3. **Check** with `node .claude/skills/tech-design/scripts/check-tech-design.mjs $0`. Fix and rerun until it prints ✓.
4. **Reader test and claim check, in parallel.** In one message start both:
   - `doc-reader` on `specs/$0/tech-design.md` with these core questions: What will a user see that's different? What needs my decision before building? What changes in a big way, and can it be undone? What's the riskiest part, and why? What's deliberately not being done? Why: a fresh reader who didn't see this conversation finds what the doc assumes but doesn't say; you can't, because you know it.
   - `claim-verifier` with the doc's path and the claims to check: every Evidence row behind a `seen` tag in What changes, plus the claims the top 3 risks rely on, at most 10 (the rest get "not checked"). Why: the script only proves the named code exists; the verifier checks the claim about it is true, and every task will be built on these claims.

   Then act on both. **Reader**, for each **blocks** spot: fix the doc, move it to Decisions needed, or reject it with the reason under `### Rejected or corrected findings`. **Minor** spots: fix the quick ones and count the rest. At most 2 reader rounds; round 2's task message lists round 1's blocking spots. **Verifier**: a **wrong** claim is fixed everywhere it's used (and if the fix changes the design, re-route it by the standing rule), with its Evidence verdict set to `corrected` and a line under Rejected or corrected findings; an **unclear** claim becomes `assumed` with "If wrong, …" (or a spike) and leaves Evidence. Record both results under the title:
   - `> Reader test: <n>/5 core and <n>/<n> own questions answered from the doc · <n> blocking spots: <n> fixed, <n> moved to Decisions, <n> rejected · <n> minor: <n> fixed`
   - `> Claims verified: <n>/<n> confirmed · <n> corrected · <n> made assumed`
5. **Final check:** `node .claude/skills/tech-design/scripts/check-tech-design.mjs $0 --final` → ✓.
6. **Write `specs/$0/state.md`** in the format in `steering/conventions.md`: Phase "Tech design drafted", Next "answer the questions, then approve".
7. **Stop for the person.** Show the approver view in this order: In short; Business questions and Technical questions (each table); Major changes; Spikes needed (and which are pending); the top risks; the two lines under the title. Say: "`/view-doc specs/$0/tech-design.md review` shows the same doc as a page with the detail folded." Ask them to answer each question and approve or change the design.
8. **On their answers:** update the doc (add `## Changed since v<n>` above the appendix, bump the version in the status line), record spike results they give you in the spike's Result cell and move its claim from `assumed` to `seen (spike Sn)`, rerun the check with `--final`, and set `state.md` to Phase "Tech design approved" with who approved and the date. Then suggest `/plan-tasks $0`.

## Gotchas
- code-explorer will find real bugs in code the spec doesn't touch (the steering names one, in `deletePage`). Put them under Not doing; don't fix them here or slip them into the design. Why: scope creep is how a reviewable change becomes an unreviewable one.
- A `seen` tag needs a path and a name the check can find in the file. If you can't point to it, it's `assumed`.
- "Alternatives considered" for a schema shape (a new table vs columns on an existing one) is a technical question, not a routine decision: it's hard to reverse.
