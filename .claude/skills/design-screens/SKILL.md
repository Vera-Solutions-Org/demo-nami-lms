---
name: design-screens
description: >
  Design for one feature: turn the approved one-pager into user flows, HTML mockups and
  Given/When/Then acceptance criteria in sdd/spec/<feature>/mockups/, with every screen
  traced to a need and every criterion traced to a flow step. Use when the team says
  "design the screens", "mock it up", or the one-pager is approved and Design starts.
user-invocable: true
---

# design-screens

## 1. Context to load (print these paths first)
- `state.md`
- `sdd/spec/<feature>/one-pager.md`: its **Needs** (N1, N2…) are what the design must cover
- `sdd/steering/user-personas.md`, `sdd/steering/design-system.md`
- The existing screens the feature changes (`app/**/page.tsx`): read only the ones the flows touch

## 2. Steps
1. List the personas this feature touches and the existing flows that change. Wait for the team.
2. Propose the screen list, in build order, and say which screens get **two options** (A/B) to compare. Wait for approval.
3. Write `mockups/flows.md`: each flow as numbered steps `F1, F2…`, written as *user action → system response*, each tagged with the need it serves `(N1)`.
4. Write one HTML file per screen (and per option): `mockups/<screen>[-a|-b].html`.
   - Use Tailwind via its CDN script, styled to match the shadcn/ui components in `design-system.md`.
   - Put `<meta name="traces" content="N1 N2">` in the `<head>`: the needs the screen serves.
   - Use realistic fictional data from the personas. Phone width must work.
5. Write `mockups/acceptance-criteria.md`: `### AC-1: <title>`, then `Flow: F2`, then Given / When / Then. At least one criterion per flow step that changes data, and at least one negative criterion.
6. Run the check (below). Fix anything it flags.
7. Update `state.md`: phase "Design (review)", screens done, open questions.

## 3. Checks (print the result)
- `node .claude/skills/design-screens/scripts/check-traceability.mjs sdd/spec/<feature>` passes:
  every need has a screen · every screen traces to real needs · every criterion names a real flow step.
- Every screen uses only components listed in `design-system.md`, or the gap is called out.

## Never
- Change code in `app/`. Design writes only to `sdd/spec/<feature>/mockups/`.
- Add needs that aren't in the approved one-pager. Raise them as open questions.
