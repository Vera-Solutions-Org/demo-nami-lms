---
name: review-code
description: Reviews a feature branch with a fresh-eyes reviewer against REVIEW.md, then verifies every finding (real rule, changed line), shows a ranked, capped table and records the person's accept / revise / reject / escalate on each. When nothing is left to fix, writes the PR description for the human reviewer (what to judge by hand, what's already checked, decisions made). Use after /build-feature, or when someone says "review the code", "review [feature]", "/review-code [feature]".
argument-hint: [feature] [base, default the branch base in state.md]
disable-model-invocation: true
---
# review-code

Goal: a review a person can act on in about 5 minutes: verdict first, existing tests that changed, findings that each cite a rule and a changed line, the dropped ones on one line, and the person's decision on each finding recorded in `specs/$0/review-findings.md`. This skill doesn't fix anything.

## Standing rules (all session)
- Find, then filter, in separate steps: the reviewer reports everything that breaks a rule; the verify script drops what isn't on a changed line or doesn't cite a real rule. Why: a reviewer told to "only report important things" follows it literally and leaves real bugs out.
- The person decides each finding. Don't argue a finding away, and don't fix it here.
- An empty findings table is a good result. Say so plainly.

## 1. Context (loaded for you)
!`node .claude/scripts/print.mjs REVIEW.md specs/$0/state.md`

## 2. Steps
<!-- Maintainers: scripts run by repo path, not ${CLAUDE_SKILL_DIR}, so the allow rules in settings.json match and there's no prompt. -->
1. **Collect the diff:** `node .claude/skills/review-code/scripts/collect-diff.mjs $0 $1`. The base is the commit on `state.md`'s Branch line (where `/build-feature` started the branch), or `$1` if given, else `main`. It writes the diff to `.claude/tmp/review-$0.diff` and prints the changed files and any existing tests that changed. If there's nothing to review, stop. If it notes uncommitted changes, tell the person they aren't in the review. If it warns that `REVIEW.md` changed, show that first.
2. **Start `code-reviewer`.** Its task message contains: the feature name `$0`, the diff path and its line count, the changed-file list from step 1, and **the full text of REVIEW.md as printed above, copied verbatim** (that's its rubric; a summary would drift). Wait for its report.
3. **Save the report** verbatim to `specs/$0/review-findings.md`, laid out as `${CLAUDE_SKILL_DIR}/template.md`.
4. **Verify:** `node .claude/skills/review-code/scripts/check-findings.mjs $0`. Paste its output under `## Verification`.
5. **Show the person**, in this order: the verdict; existing tests changed or deleted; the kept findings as a table (`file:line` · rule · what's wrong · severity · fix), must fix first; one line "Dropped: N (why)"; the Unsure list.
6. **Ask for a decision on each kept finding:** accept (fix it), revise (fix it differently: say how), reject (wrong or not worth it: say why), escalate (needs someone else). Record them in the Decisions table and the `Accepted: <n> of <m>` line. Why record it: the accept rate tells you over time whether the reviewer earns its place.
7. **Hand back.** No accepted or revised findings: go to step 8. Otherwise, append each accepted or revised finding to `specs/$0/tasks.md` as a small fix task (next free `Tn` · `Fix: <finding in plain words>`, one row in the plan table with its Size, the usual block fields including the Tech line, worded as the person decided it in this conversation, unticked), then set Phase "Building" and Next `/build-feature $0`. No re-plan and no new approval: the design and tasks are already approved, and these are small corrections the person just decided.
8. **Write the PR description** (only when nothing is left to fix) to `specs/$0/pr-description.md` from `${CLAUDE_SKILL_DIR}/pr-template.md`. It's for the senior developer who reviews the PR: what needs their judgement, what was already checked and how, what people decided. Why: our pain point is review burden; the description tells the reviewer where to spend their five minutes and shows the evidence for the rest.
   - **Gather, don't invent.** Each section comes from a file: What and why ← tech design In short; Review these by hand ← every task's Reviewer checks and Needs a person, the tech design's Major changes and rule exceptions, any escalated finding, the reviewer's Unsure list, and every `state.md` "Changed from the plan" item with "agreed by: nobody yet"; Decisions ← the answered `Qn` / `TQn`; Major changes ← the tech design's Major changes, with its "Can it be undone?" answer; Checked for you ← `test-evidence.md`, one row per AC listing its tests (kind from where the test file lives: `lib/domain` unit, `lib/data` data, `e2e` browser); Claude's review ← `review-findings.md` (this one and earlier reviews in its header); Not in this PR ← Not doing; Try it ← the tasks' Works when lines. Numbers in the header come from `git diff --shortstat <base>..HEAD` and `git log --oneline <base>..HEAD`.
   - **A missing source is "not recorded", never rebuilt.** If a section's source doesn't exist (no Major changes in the tech design, no claims-verified line), write "not recorded in <file>" there. Why: a reviewer trusts this page; a reconstruction looks like a fact somebody checked.
   - **Only claim what you saw.** Run `npm run verify`, `npm run typecheck`, `npm run lint` and `npm run test:e2e` now and put the real result in the Checked line (✗ if one fails, and say so to the person). An AC without a test seen failing first is listed under Review these by hand, not Checked for you.
   - **Point at the code** in Review these by hand: path + function or component name, never line numbers. Why: the reviewer jumps straight to it; line numbers shift with any later commit.
   - Keep Review these by hand to what truly needs a person (aim for 7 or fewer). Over 7: group related items under one question (e.g. all the unagreed plan changes as one item); never drop one. Routine tasks go under Safe to skim with why they're safe.
   - **One PR per branch.** If `tasks.md` planned several PRs and the branch holds them all, say so in the header line ("planned as 5 PRs, all on this branch") and ask the person whether to split before opening it.
   - **Base branch:** `state.md` records a base commit, not a branch. Use the branch that commit is on (`git branch --contains <base commit>`, preferring `main`); if it's unclear, ask the person.
   - Set `state.md` to Phase "Review", Next: "open the PR: `gh pr create --base <base branch> --title "<title>" --body-file specs/$0/pr-description.md`". Tell the person: "`/view-doc specs/$0/pr-description.md pr` shows it as a reviewer's checklist page; add `artifact` for a link to send."

## Gotchas
- The reviewer can't see this conversation, and that's the point: don't add your own view of the code to its task message.
- A finding on code this diff didn't touch is dropped as pre-existing even if it's a real bug. Note it for a separate ticket; it doesn't belong in this review.
- To compare with Anthropic's built-in reviewer on the same rules, run `/code-review`; it reads `REVIEW.md` too.

## Never
- Push or open the PR. Why: that's the person's call; step 8 only writes the description.
- Edit code in this skill (adding fix tasks to `tasks.md` in step 7 is fine). Why: fixes are their own small task, built test-first and reviewed like any other.
- Change `REVIEW.md` to make a finding go away. Why: the rubric is the judge; it changes in its own reviewed PR (edits are denied by settings).
