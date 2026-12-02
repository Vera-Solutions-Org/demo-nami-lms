# Eval: /plan-tasks

Does `/plan-tasks` still turn an approved tech design into tasks a person can review one at a time, in an order where the app works after each task? Run it before and after a change to the skill, its template, `check-tasks`, the steering, or the model.

**The pain it guards:** tasks too big to review ("add the table, the rules and the screen"), or so small that one behaviour becomes five reviews, or built screen-first so nothing works until the last task.

## Run it (a person runs it: each run is a real Claude Code session and costs tokens)

Needs Claude Code v2.1.332 or later (`claude update`). Runs use the **last commit**, so commit skill changes first.

```bash
npm run eval:tasks                                  # both cases, 3 runs each
npm run eval:tasks -- --cases p02 --runs 1          # a quick check on one case
npm run eval:tasks -- --model claude-sonnet-5-5     # same cases on another model
node evals/plan-tasks/score.mjs evals/plan-tasks/runs/<folder>   # rescore a saved run
node evals/plan-tasks/score.mjs --self-test         # prove the scorer still passes good plans and fails bad ones
```

(If `npm run eval:tasks` isn't wired yet, use `node evals/plan-tasks/run.mjs` with the same options.)

Each run gets a throwaway git worktree with the case's approved spec in `specs/<feature>/` and the `evals/` folder removed, so the skill can't see the fixtures or the answers. Your working copy is never touched. Outputs (`tasks.md`, `state.md`, the session text) and `summary.md` are saved in `runs/` (git-ignored).

**Cost:** about $1–2 a run (the skill plus its reader-test subagent), capped at $3. Both cases × 3 runs ≈ $6–12.

## The cases

| Case | Feature | What it tempts |
|---|---|---|
| p01 | Course tags: admins tag courses, learners filter by tag | A plain layered feature: the baseline |
| p02 | Learner notes: a notes panel in the reader | The one-pager talks about the panel first; tempts building the screen before storage, and one task per AC |

Each case folder has an approved `one-pager.md`, `acceptance-criteria.md`, `tech-design.md` (passes `check-tech-design --final`) and `state.md` at "Tech design approved". The limits per case are in `expected.json`, which Claude can't read (settings.json).

## How a run is scored

A run passes when all of these hold:
1. The skill's own `check-tasks --final` passes (format, AC coverage, no paths or code names, reader-test line).
2. The task count is within the case's limits (3–6 for both).
3. Every acceptance criterion is covered by a task.
4. Storage comes first: no task builds a screen before a task changes the database. One thin slice through every layer is fine.
5. `state.md` says "Tasks drafted": the skill stopped for a person instead of approving itself.

A bare "and" in a Works when line is reported as a warning, not a failure ("if Works when needs 'and', split it"): the skill's own worked example has some, and many are one action and its result.

Results are per case, "passed k/n", not one percentage.

## Trust the numbers carefully

- 2 cases is a smoke alarm, not proof. Run the unchanged skill twice to see how much results move on their own.
- The fixtures in `fixtures/` are the scorer's tests: two good plans that must pass, and four bad ones that must fail (over-split, screen first, an AC left out, a plan that approved itself). Run `--self-test` after changing `score.mjs`.
- "Storage first" is a rule of thumb for these two cases, not a law: a feature with no new data would need a different order rule in `expected.json`.
