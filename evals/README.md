# evals/

**Test cases check the app. Evals check the harness that built it.**

## write-test-cases
- `golden/NN-name/`: one existing Stepladder behaviour each (never the feature being built today).
  - Input: `feature.md`, `mockups/flows.md`, `mockups/acceptance-criteria.md`
  - Expected: `expected/test-case.md`, written and checked by a person
- `run.mjs`: sends the skill's instructions + QA steering + each input to headless Claude, then scores:
  1. **Code checks** (always): the team's format; a positive and a negative case per criterion.
  2. **LLM judge** (`--judge`): missed expected cases, or invented behaviour. A person spot-checks it.

```bash
node evals/write-test-cases/run.mjs             # score: passes / 5
node evals/write-test-cases/run.mjs --judge
node evals/write-test-cases/run.mjs --model haiku
```
Run it in a normal terminal (not inside a Claude Code session). Outputs go to `runs/<timestamp>/` (git-ignored).

## The workshop moment
1. Run the evals; read the score.
2. Change one line in `.claude/skills/write-test-cases/SKILL.md`, e.g. delete "and one **negative**" in step 2, or switch the model.
3. Run again and compare.

## Growing the dataset
Every reviewed `test-case.md` from a real feature can become a new pair: copy its specs to `input`, the approved cases to `expected`.
