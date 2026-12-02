---
paths: ["app/**"]
purpose: Next.js 16 App Router gotchas in this repo (Cache Components on)
owner: "@eng-leads"
---
# App Router (Next.js 16, Cache Components on)

- Every route that reads data or cookies has its own `loading.tsx` returning `<PageLoading variant=…/>` (`components/app/page-loading.tsx`). Why: with Cache Components, a dynamic read outside a Suspense boundary fails the build.
- The root layout reads no data; anything that reads a cookie sits inside its own `<Suspense>` (see how `app/layout.tsx` renders `SiteHeader`, and the `<Suspense>` inside `components/app/site-header.tsx`).
- Pages start with `requirePersona("admin" | "learner")`, then read through `lib/data` (R1, R4). Bad or unknown ids → `notFound()`.
- Route props use the generated type and are awaited: `{ params }: PageProps<"/learn/courses/[slug]">`, then `await params`.
- After a write, an action calls `refresh()` (from `next/cache`) or `redirect()`. We don't use `use cache`, `cacheTag` or `revalidatePath`.
- Not sure an API works this way in Next.js 16? Read `node_modules/next/dist/docs/` before writing it.
