# Design system

> **Phase:** Design (and Build, for UI). Stepladder uses **shadcn/ui** (Radix primitives, Tailwind 4). Components live in `components/ui/`; app-level pieces in `components/app/`.

## Components we use
| Need | Use | Notes |
|---|---|---|
| A thing the user owns (a course) | `Card` (+ `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`) | `size="sm"` for list items |
| A list of records (sessions, learners) | `Table` | One row per record; actions in the last column, right-aligned |
| Status | `StatusBadge` (`components/app/`) over `Badge` | Labels come from `lib/domain/course-status.ts` |
| Progress | `Progress` | Value from `progressPercent()` |
| Action | `Button` | **One primary button per screen area.** Secondary actions: `variant="outline"` |
| Links styled as buttons | `buttonVariants({ variant, size })` on `<Link>` | |
| Loading | `PageLoading` via the route's `loading.tsx` | |

Need something else? Add it with `npx shadcn@latest add <name>`. Don't hand-build a component shadcn has.

## Layout
- Content width `max-w-5xl`, page padding from the root layout. Headings: `text-2xl font-semibold` (page), `text-lg font-semibold` (section).
- Grids: `grid gap-4 sm:grid-cols-2` (or `-3`). Everything stacks on a phone.
- Back links at the top: `← My courses` style, `text-sm text-muted-foreground`.

## Copy
- Plain, short, second person: "You've finished the online modules."
- Status words: Not started · In progress · Completed · Certificate ready.
- Never blame the user. Say what happens next.

## Accessibility
- Every form control has a visible label or text. Buttons say what they do ("Mark module complete", not "Submit").
- Don't use colour alone for status; the badge text carries it.
- Add `data-testid` on rows and cards that tests need to find (`session-<id>`, `roster-<learnerId>`).

## Mockups (Design phase)
HTML files in `sdd/spec/<feature>/mockups/`, one per screen, using Tailwind classes that match these components. They open in a browser with no build step (Tailwind via its CDN script is fine in mockups only).
