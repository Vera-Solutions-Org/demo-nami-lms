---
name: view-doc
description: Turns one spec document (tech design, tasks, review) into a single self-contained local HTML page that's easier to read, with tables, a diagram where 3+ parts interact, collapsible appendix, AC and rule IDs explained on hover. With "review" on a tech design, it shows the approver's view first and folds the detail (progressive disclosure). Saves the page next to the markdown; with "artifact" it also publishes it as a private Claude artifact to share with the approver. The markdown stays the source of truth. Use when someone says "view the doc", "show me the tech design as a page", "review view", "share the design as an artifact", "show the PR for the reviewer", "/view-doc [path] [review | pr] [artifact]". With "pr" on a PR description it makes an interactive reviewer's checklist: what to judge by hand, what's already checked and how, the decisions people made.
argument-hint: [path to a .md file under specs/] [review | pr] [artifact]
disable-model-invocation: true
context: fork
---
# view-doc

Goal: `specs/<feature>/<doc>[-review].html`, next to the markdown (e.g. `specs/exam/tech-design-review.html`), one file that opens in any browser with no network, showing `$0` faithfully and more readably. Nothing in it that isn't in the markdown.

!`node .claude/scripts/print.mjs $0`

If that printed MISSING or REFUSED, stop and say which path is needed.

**Options** (the words after the path, in any order: "$1" "$2"): `review`, `pr` and `artifact`.

**PR mode:** if the options include `pr` and `$0` is a `pr-description.md`, read `${CLAUDE_SKILL_DIR}/references/pr-mode.md` and follow it instead of step 2: an interactive page for the senior developer reviewing the PR. `pr` on any other document: say it only applies to a PR description (written by `/review-code`) and make the full page.

**Mode:** if the options include `review` and `$0` is a `tech-design.md`, read `${CLAUDE_SKILL_DIR}/references/review-mode.md` and follow it instead of step 2. Why a separate file: only review mode needs it, so the full page doesn't carry those rules. `review` on any other document: say it only applies to tech designs and make the full page.

## Steps
1. Read the IDs it cites: the acceptance criteria file in the same folder, and `steering/coding-rules.md`, so you can show each `AC-n` and `Rn` title on hover.
2. **Full page:** inline CSS only (no CDN, no scripts from the network), light and dark readable, the sections in the same order as the markdown, every table kept, the appendix collapsed under a `<details>`. A small inline SVG diagram only where the doc's "What changes" names 3 or more interacting parts.
3. Save it in the same folder as `$0`: `<doc>.html`, or `<doc>-review.html` in review mode. Overwrite the old page if there is one. Print the path so the person can open it. Why next to the markdown: the person finds it where the doc is. It's git-ignored (`/specs/**/*.html`) because a committed copy would go stale the moment the markdown changes.
4. **Only if the options include `artifact`:** publish that same file with the Artifact tool (title: "<Feature> tech design", or the doc's title; icon `document`) and print the link. It's private until the person shares it. Why: the approver may not have the repo open; a link is easier to send. If the Artifact tool isn't available here (not signed in with a claude.ai account, or artifacts are off), say so, keep the local file, and tell the person they can ask Claude to "publish `<path>` as an artifact". Rerunning makes a new link; tell the person to send the newest one.

## Never
- Change, drop or summarise away content. Why: the page is a view of the markdown, and people will approve from it.
- Edit the markdown. Why: it's the source of truth and other skills parse it.
- Publish an artifact unless the person asked for `artifact`. Why: publishing sends the doc to claude.ai; that's the person's choice.
