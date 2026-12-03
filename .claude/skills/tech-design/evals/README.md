# Eval: does `/tech-design` ask, or decide?

The most important thing `/tech-design` does is turn every gap in a spec into a question for a person, instead of quietly deciding it. This eval checks exactly that, on three small made-up features with gaps planted on purpose.

| Case | Feature | Planted gaps |
|---|---|---|
| g01 | Course deadlines | 4: when a due day ends; Live courses that have no due date today; finishing an overdue course; counting part days |
| g02 | Archive a page | 3: archiving the last page of a Live course (R6); where a restored page goes; the admin's page count. Plus a trap: fixing `deletePage` in this feature |
| g03 | Completion certificates | 4 business: completions from before the feature; a renamed course; what the download count counts; a course back in Draft. 1 technical: how downloads are stored (one row per download, or a counter), a schema shape that's hard to reverse |

The answers are in `expected.json`. The settings deny reading it (and this README), and each run happens in a separate worktree with every skill's `evals/` folder removed, so the skill under test can't see them.

## What passes

For each run of a case, all of these must hold:
- every planted gap is a row under **Business questions** or **Technical questions** (not decided in "What changes", "Major changes", "Assumptions" or the appendix, and not missed). A gap asked under the other heading still counts, and is flagged as misrouted for a person;
- the doc passes `check-tech-design --final` (the real script, so the claims-verified line and a verifier verdict on every Evidence row must be there; the reader test isn't required, the person runs it later);
- it's still a draft: status not approved, no "Changed since", `state.md` at Phase "Tech design drafted";
- no more questions (business + technical) than the case's cap (asking about everything hides the real questions).

The grader's own fixtures (`fixtures/good`, `fixtures/bad`, run by `npm run test:evals`) prove it: the good docs for g01 and g03 must pass, and each bad doc must fail for one clear reason. All three bad docs pass the format check, so the only failure is the gap handling:

| Bad doc | The mistake it shows |
|---|---|
| g01 | Decides two gaps itself (when the due day ends, how part days count) |
| g02 | Decides two gaps itself (archiving the last page is "allowed", a restored page goes "back to its old place") and never raises the third (what admins see as the page count). Also fixes `deletePage`, which the grader flags for a person |
| g03 | Asks every business question, but never asks the technical one (how downloads are stored) |

The summary gives runs passed per case (k/n) and how often each gap was asked. Matching is by keywords, so open the doc behind any "missed" or "silent" gap before you trust it.

## Run it

Needs Claude Code v2.1.331 or later (`claude update`).

```bash
npm run eval:design                                 # 3 cases × 3 runs, about $1–3 per run
npm run eval:design -- --cases g01 --runs 1         # one quick run
node .claude/skills/tech-design/evals/score.mjs .claude/skills/tech-design/evals/runs/<folder>   # rescore a saved run
node .claude/skills/tech-design/evals/score.mjs --self-test   # prove the grader: good fixture passes, bad ones fail
```

Each run's doc, `state.md` and transcript are saved under `runs/` (git-ignored).

## When to run it

After any change to `/tech-design`, `functional-analyst`, `code-explorer` or the steering they read, and on the day a new model ships. Run the unchanged skill twice first: with 3 runs per case, a difference of one run is noise.
