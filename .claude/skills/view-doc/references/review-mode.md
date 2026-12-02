# Review mode: the approver's view of a tech design

The reader is a senior engineer who must decide "can I approve this?" in about five minutes, and who wasn't in the conversation that wrote it. Show what needs their judgement first, and put everything else one click away. This is **progressive disclosure**: the same document, read in layers. Nothing is hidden for good, and nothing is added.

## The one rule
**The doc decides what's important, not you.** Level 1 is built only from the doc's own approver sections. Don't rank, reword or drop items by your own judgement. Why: the approver signs off on this page, so it must be the same every time it's generated and match the markdown exactly.

## Level 1: the first screen ("Can I approve this?")
In this order, visible without scrolling on a laptop as far as possible:
1. The title, the status line, and a **status strip**: the counts of business questions, technical questions, major changes and pending spikes (e.g. "4 business · 2 technical · 3 major changes · 1 spike pending"), then the reader-test and claims-verified lines as two small badges.
2. **In short**, as written.
3. **Decisions needed**: two compact lists, Business then Technical. Each item shows its ID, the question and the recommended option, on one line.
4. **Major changes**: each change with its "Can it be undone?" answer as a badge (yes / partly / no).
5. **Spikes**: each spike's question and its Result; "pending" in a warning colour.
6. **Top risks**: each risk on one line.
7. One line linking to Assumptions and Not doing (Level 2).

## Level 2: per item, on click ("Why?")
Each Level 1 item is a `<details>`. Opening it shows, from the doc: the full options and trade-offs, the recommendation and its reason, the ACs and rules it cites (titles on hover), and the "What changes" rows whose basis points to it (`decide: Qn` / `decide: TQn`). Assumptions and Not doing are full lists here.

## Level 3: the builder view ("Is it true?")
One `<details>` per appendix section, closed: Technical decisions, How each AC is met, Evidence (show the Verifier column as a badge: confirmed / corrected / not checked), More risks, Details, Rejected or corrected findings. Also the full "What changes" table.

## Viewer's note (optional, clearly labelled)
After Level 1, if a routine item in the appendix's Technical decisions looks like it meets the doc's own test for a technical question or a major change (a schema shape, a change to existing data, a new dependency, a rule exception), add a box titled **"Viewer's note: you may want to look at"** listing it with one sentence on why. Style it differently from the doc's content, and say "This is the viewer's suggestion, not part of the design." Never move, hide or reword anything because of it. If nothing qualifies, leave the box out.

## Format
Inline CSS only, light and dark readable, no network. Save as `specs/<feature>/tech-design-review.html` (next to the markdown) and print the path. Then SKILL.md step 4 (artifact) applies as usual.
