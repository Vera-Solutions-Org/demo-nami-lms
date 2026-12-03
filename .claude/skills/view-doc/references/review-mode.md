# Review mode: the approver's view of a tech design

The reader is a senior engineer who must decide "can I approve this?" in about five minutes, and who wasn't in the conversation that wrote it. Show what needs their judgement first, and put everything else one click away. This is **progressive disclosure**: the same document, read in layers. Nothing is hidden for good, and nothing is added.

## The one rule
**The doc decides what's important, not you.** Level 1 is built only from the doc's own approver sections. Don't rank, reword or drop items by your own judgement. Why: the approver signs off on this page, so it must be the same every time it's generated and match the markdown exactly.

## Build it from the template
Copy `${CLAUDE_SKILL_DIR}/references/template.html`, exactly as SKILL.md step 2 says for the full page. Its style, script, header, text rules and `#ids` rules all apply unchanged. What differs is the order and the layering: the sections below replace the template's section blocks. Why the same template: the approver sees the same look, badges and counts in both views, and the counts still come from the content.

**The item pattern** (used for every Level 1 item): one closed card per item, its one-line summary visible, the detail inside.
```html
<details class="card fold item" id="q1" data-title="{{the question, as written}}">
  <summary><span class="id">Q1</span><span>{{the question, as written}}</span><span class="right rec">{{recommended letter}}</span></summary>
  <div class="body">…Level 2 detail…</div>
</details>
```
`id` is the item's ID in lower case (`q1`, `tq2`, `s1`), so chips elsewhere link to it and open it. `data-title` gives those chips their hover text. Items without an ID in the doc (major changes, risks) leave out `id` and `data-title`.

## Level 1: the first screen ("Can I approve this?")
In this order, visible without scrolling on a laptop as far as possible:
1. **Header**: as in the template. The stats card is the status strip. Its rows, and only these: Business questions `#business > details`, Technical questions `#technical > details`, Major changes `#major > details`, Spikes pending `#spikes [data-v=pending]`, Risks `#risks > details, #more-risks tbody tr`, Claims confirmed `#evidence [data-v=confirmed]` (with `class="good"`).
2. **In short**: the template's In short block, as written.
3. **Decisions needed**: `<h3>Business questions</h3><div id="business" class="stack">` holding one item per question, then the same with `id="technical"` for technical questions. Summary: ID, question, recommended option letter (`class="right rec"`).
4. **Major changes**: `<div id="major" class="stack">`, one item per change. Summary: the change, then `<span class="right" data-badge>` holding only the first word of its "Can it be undone?" cell (Yes / Partly / No).
5. **Spikes**: `<div id="spikes" class="stack">`, one item per spike with its ID. Summary: the question, then `<span class="right" data-badge>` holding the first word of its Result (`pending` gets the warning colour). If the doc says none are needed: `<div id="spikes" class="card note">` with the doc's whole text for that section.
6. **Top risks**: `<div id="risks" class="stack">`, one item per risk in the doc's Risks table. Summary: the risk. Then the doc's "+n more risks" line as the template's `p.more` link to `#more-risks`, then any paragraph under the table as `p.after`.
7. Last in the Risks section, one line: `<p class="more">Also: <a href="#assumptions-card">Assumptions</a> · <a href="#not-doing-card">Not doing</a> · <a href="#changed-card">Changed since vN</a></p>` (leave out a link whose section the doc doesn't have).

Nav labels: In short, Decisions, Major changes, Spikes, Risks, Also, Builder view.

## Level 2: per item, on click ("Why?")
Inside each item's `.body`, from the doc and nothing else:
- **A question**: `<div class="opts">` with the options cell as written (the script lists them), then `<p><strong>Recommended:</strong> {{the Recommended cell, whole}}</p>`, then, if any "What changes" rows have the basis `decide: <this ID>`, a small table of those rows (Layer, What changes, Basis with `data-badge`), copied.
- **A major change**: `<p><strong>Why:</strong> {{Why cell}}</p><p><strong>Can it be undone?</strong> {{the whole cell}}</p>`.
- **A spike**: every column of its row other than the question, each as `<p><strong>{{column}}:</strong> {{cell}}</p>`.
- **A risk**: `<p><strong>What we do:</strong> {{cell}}</p>`.

The ACs and rules an item cites turn into chips with hover titles on their own, from `#ids`.

Then `<section id="also" data-nav="Also">` holds three closed cards, each a `details.card.fold` with a `.count`: `id="assumptions-card"` (Assumptions: check these, `data-unit="assumption,assumptions"`, the list as `<ul id="assumptions">`), `id="not-doing-card"` (Not doing, `data-unit="item,items"`), and `id="changed-card"` (Changed since vN, `data-unit="change,changes"`). Full lists, as written, as plain `<ul>` (not `ul.items`: the card already frames them). The section has no heading of its own; the cards carry the titles.

## Level 3: the builder view ("Is it true?")
`<section id="builder" data-nav="Builder view"><h2>Appendix: builder view</h2>`, holding first a closed card `id="what-changes-card"` titled "What changes" (`data-unit="row,rows"`) with the template's whole What changes block inside it: diagram, filter, the table with `id="changes"`, and the paragraph under it. Then the template's appendix cards, unchanged: Technical decisions, How each AC is met, Evidence (Verifier as a badge: confirmed / corrected / not checked), More risks, Details, Rejected or corrected findings.

## Viewer's note (optional, clearly labelled)
After Level 1 (before `#also`), if a routine item in the appendix's Technical decisions meets the test for a technical question or a major change and isn't already one (the test: a schema shape, a change to existing data, a new dependency, a rule exception, a new route or permission), add:
```html
<aside class="card vnote"><h3>Viewer's note: you may want to look at</h3>
  <p class="who">This is the viewer's suggestion, not part of the design.</p>
  <ul><li>{{the decision, quoted short}}: {{one sentence on why}}</li></ul></aside>
```
Its own style keeps it apart from the doc's content. Never move, hide or reword anything because of it. If nothing qualifies, leave the box out.

## Save
`specs/<feature>/tech-design-review.html`, next to the markdown, and print the path. Then SKILL.md step 4 (artifact) applies as usual.
