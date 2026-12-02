---
name: view-doc
description: Turns one spec document (tech design, tasks, review) into a single self-contained local HTML page that's easier to read, with tables, a diagram where 3+ parts interact, collapsible appendix, AC and rule IDs explained on hover. With "review" on a tech design, it shows the approver's view first and folds the detail (progressive disclosure). The markdown stays the source of truth. Use when someone says "view the doc", "show me the tech design as a page", "review view", "/view-doc [path] [review]".
argument-hint: [path to a .md file under specs/] [review]
disable-model-invocation: true
context: fork
---
# view-doc

Goal: `.claude/tmp/view/<feature>-<doc>[-review].html`, one file that opens in any browser with no network, showing `$0` faithfully and more readably. Nothing in it that isn't in the markdown.

!`node .claude/scripts/print.mjs $0`

If that printed MISSING or REFUSED, stop and say which path is needed.

**Mode:** if the second argument is `review` (it is "$1") and `$0` is a `tech-design.md`, read `${CLAUDE_SKILL_DIR}/references/review-mode.md` and follow it instead of step 2. Why a separate file: only review mode needs it, so the full page doesn't carry those rules. `review` on any other document: say it only applies to tech designs and make the full page.

## Steps
1. Read the IDs it cites: the acceptance criteria file in the same folder, and `steering/coding-rules.md`, so you can show each `AC-n` and `Rn` title on hover.
2. **Full page:** inline CSS only (no CDN, no scripts from the network), light and dark readable, the sections in the same order as the markdown, every table kept, the appendix collapsed under a `<details>`. A small inline SVG diagram only where the doc's "What changes" names 3 or more interacting parts.
3. Save it to `.claude/tmp/view/` (git-ignored) and print the path so the person can open it.

## Never
- Change, drop or summarise away content. Why: the page is a view of the markdown, and people will approve from it.
- Edit the markdown. Why: it's the source of truth and other skills parse it.
