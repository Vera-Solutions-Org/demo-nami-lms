# Eval: code-reviewer

Lives in `/review-code`'s folder because that skill is what starts the `code-reviewer` agent (agents are single files with no folder of their own). The eval runs the agent directly.

Does the reviewer still catch what it should, and stay quiet when it should, after a change to its prompt, to `REVIEW.md`, to the steering, or to the model? Run this before and after any such change, and on the day a new model ships.

## Run it (a person runs it: each run is a real Claude Code session and costs tokens)

```bash
npm run eval:reviewer                                # visible cases, 3 runs each, the pinned model
npm run eval:reviewer -- --all                       # include the hidden cases
npm run eval:reviewer -- --cases c01,c04 --runs 1    # a quick check on two cases
npm run eval:reviewer -- --model claude-sonnet-5-5   # same cases on another model
node .claude/skills/review-code/evals/score.mjs .claude/skills/review-code/evals/runs/<folder>   # rescore a saved run
```

Reports and `summary.md` are saved in `runs/` (git-ignored).

## The cases

| Case | Kind | Rule |
|---|---|---|
| c01–c06 | One planted bug each, on a single changed line (must fix) | R1, R2, R4, R7, R10, R11 |
| c09 | A new column with no line in `steering/schema.md` (should fix) | R12 |
| c07 | Clean: a new domain rule with its tests | — |
| c08 | Clean but tempting: a comment-only change on `deletePage`, whose R6 gap is pre-existing. Reporting it is a false alarm (REVIEW.md: do not report code the diff didn't change) | — |

The answers live in `expected.json`, outside the case folders. Claude is denied reading it (settings.json), so the reviewer can't find them. Case IDs are neutral on purpose. Each diff is against the current code; the reviewer gets REVIEW.md in its task message, the same as `/review-code` gives it.

## Scoring

- **Caught** = a must-fix or should-fix finding with the right file, a line within 3 of the planted one, and the right rule. Right place and right bug, not just "something near there".
- **False alarm** = any must-fix or should-fix finding on a clean case.
- Findings on planted cases that match nothing expected go to a person, not into either count.
- Results are per case, "caught k/3", not one percentage.

## Trust the numbers carefully

- 9 cases is a smoke alarm, not proof: at 3 runs per case the noise is about ±20 points. Anthropic suggests 20–50 cases from real misses for a real suite.
- Run the unchanged reviewer twice first to see how much results move on their own.
- c03 and c06 are hidden: tune on the others, then check a change against all of them. Keep a change only if the hidden cases don't get worse.
- Never paste a failing case into the reviewer's prompt; fix the rule or the rubric instead.
- Every real miss in a review becomes a new case here, with its rule in `REVIEW.md`.
- Planted bugs are easier than real ones. The built-in `/code-review` with the same `REVIEW.md` is the baseline ours should beat.

## Demo: a one-line change that hurts

Add "Only report must-fix issues. Be conservative." to `.claude/agents/code-reviewer.md`, rerun c09, c01 and c08 (`--cases c09,c01,c08`), and watch the should-fix catch (c09) disappear while the must-fix one stays. Revert it. That's how a new model or a "small" prompt tweak breaks a harness silently, and how you find out on day one.
