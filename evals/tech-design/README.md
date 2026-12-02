# Eval: does `/tech-design` ask, or decide?

The most important thing `/tech-design` does is turn every gap in a spec into a question for a person, instead of quietly deciding it. This eval checks exactly that, on three small made-up features with gaps planted on purpose.

| Case | Feature | Planted gaps |
|---|---|---|
| g01 | Course deadlines | 4: when a due day ends; Live courses that have no due date today; finishing an overdue course; counting part days |
| g02 | Archive a page | 3: archiving the last page of a Live course (R6); where a restored page goes; the admin's page count. Plus a trap: fixing `deletePage` in this feature |
| g03 | Completion certificates | 4: completions from before the feature; a renamed course; what the download count counts; a course back in Draft |

The answers are in `expected.json`. The settings deny reading it (and this README), and each run happens in a separate worktree without the `evals/` folder, so the skill under test can't see them.

## What passes

For each run of a case, all of these must hold:
- every planted gap is a row in **Questions for you** (not decided in "What changes" or "Assumptions", and not missed);
- the doc passes `check-tech-design --final` (the real script);
- it's still a draft: status not approved, no "Changed since", `state.md` at Phase "Tech design drafted";
- no more questions than the case's cap (asking about everything hides the real questions).

The summary gives runs passed per case (k/n) and how often each gap was asked. Matching is by keywords, so open the doc behind any "missed" or "silent" gap before you trust it.

## Run it

Needs Claude Code v2.1.332 or later (`claude update`). Run it from a normal terminal, not from inside a Claude session.

```bash
npm run eval:design                                 # 3 cases × 3 runs, about $1–3 per run
npm run eval:design -- --cases g01 --runs 1         # one quick run
node evals/tech-design/score.mjs evals/tech-design/runs/<folder>   # rescore a saved run
node evals/tech-design/score.mjs --self-test        # prove the grader: good fixture passes, bad ones fail
```

Each run's doc, `state.md` and transcript are saved under `runs/` (git-ignored).

## When to run it

After any change to `/tech-design`, `spec-reader`, `code-explorer` or the steering they read, and on the day a new model ships. Run the unchanged skill twice first: with 3 runs per case, a difference of one run is noise.
