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

**Mode:** if the options include `review` and `$0` is a `tech-design.md`, read `${CLAUDE_SKILL_DIR}/references/review-mode.md` and follow it: it uses step 2's template and rules, with its own order and layering of the sections. Why a separate file: only review mode needs it, so the full page doesn't carry those rules. `review` on any other document: say it only applies to tech designs and make the full page.

## Steps
1. Read the IDs it cites: `acceptance-criteria.md` and `one-pager.md` in the same folder, and `steering/coding-rules.md`, so you can show each `AC-n`, `Nn` and `Rn` title on hover.
2. **Full page:** copy `${CLAUDE_SKILL_DIR}/references/template.html` and fill it. Keep its `<style>` and `<script>` exactly as they are: they work out every count, badge colour, chip, sort, filter, nav link and the diagram layout from the content. Why: every page looks the same, and no number on it can disagree with the doc. Your part is the content, copied from the markdown into the template's blocks:
   - One `<section id data-nav>` per `##` heading, in the markdown's order; delete a block the doc doesn't have. Markdown tables become `<table>` with `<thead>`/`<tbody>`, every row and cell kept.
   - Header: the title and feature, then one pill per status line. Status: the text before the first " · ". Reader test: the text up to the first "." (without it). Claims verified: the whole line. Any words a pill leaves out go in a `.sub` line under the pills, word for word. Nothing appears twice. Keep a stats-card row whenever the doc has that section, even with no rows ("None needed" shows 0); drop it only when the section isn't in the doc.
   - Text: `<code>` only where the markdown has backticks (escape `<`, `>`, `&` inside it); everything else stays plain text. Remove every `<!-- -->` comment the template carries: they're instructions to you, not content. Markdown that doesn't show when rendered (HTML comments, the `---` rule, the `>` markers) has no place on the page; a line like "+4 more risks in the appendix" is text (the template's `p.more` link), not a table row.
   - Decisions: `class="ids"` on the table, `class="id"` on the ID cell, `class="opts"` on options, `class="rec"` on the recommendation.
   - `data-badge` on every cell that starts with a status word: "Can it be undone?", Basis, Verifier, a spike's Result.
   - What changes: fill `#flow` only when the table names 3 or more of the layers below; otherwise delete the diagram card and the `#flow` script. It starts empty on purpose. The layers and calls are fixed, taken from "How a request flows" in `steering/architecture.md` (Page and Interaction → UI, Action → Actions, Data → Data, Rules → Domain; the database is what Data's SQL writes to):

     | Layer in the table | Place | Edge out, with its label |
     |---|---|---|
     | UI | `row`, 1st | → Actions, "Server Action" |
     | Actions | `row`, 2nd | → Data, "one data call" |
     | Data | `row`, 3rd | → Domain, "domain rules"; → Database, "SQL" |
     | Domain | `below` | none |
     | Database | `below` | none |

     Use the table's own spelling of each layer. Leave out a layer the table doesn't have, and every edge to or from it. A table layer not in this map goes at the end of `row` with no edges; say so when you print the path. Why fixed: the diagram should be the same on every run, and it shows the app's request flow, which doesn't change per feature.
   - Appendix: one `details.fold` card per `###` heading, closed.
   - `#ids`: the title of every `AC-n`, `Rn` and `Nn` the doc cites, word for word, never paraphrased, with backticks and `**` removed. `AC-n`: the heading text after "AC-n · ". `Rn`: the rule's bold lead after "Rn. ", without trailing punctuation (colon, comma or full stop). `Nn`: the one-pager line after "Nn. ".
   - A document that isn't a tech design (tasks, review findings): the same template with that document's own sections. Tables stay tables, lists become `ul.items`, an appendix becomes cards, and the stats card counts its own sections.
3. Save it in the same folder as `$0`: `<doc>.html`, or `<doc>-review.html` in review mode. Overwrite the old page if there is one. Print the path so the person can open it. Why next to the markdown: the person finds it where the doc is. It's git-ignored (`/specs/**/*.html`) because a committed copy would go stale the moment the markdown changes.
4. **Only if the options include `artifact`:** publish that same file with the Artifact tool (title: "<Feature> tech design", or the doc's title; icon `document`) and print the link. It's private until the person shares it. Why: the approver may not have the repo open; a link is easier to send. If the Artifact tool isn't available here (not signed in with a claude.ai account, or artifacts are off), say so, keep the local file, and tell the person they can ask Claude to "publish `<path>` as an artifact". Rerunning makes a new link; tell the person to send the newest one.

## Never
- Change, drop or summarise away content. Why: the page is a view of the markdown, and people will approve from it.
- Edit the markdown. Why: it's the source of truth and other skills parse it.
- Publish an artifact unless the person asked for `artifact`. Why: publishing sends the doc to claude.ai; that's the person's choice.
