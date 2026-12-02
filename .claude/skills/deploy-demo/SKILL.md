---
name: deploy-demo
description: Puts a reviewed feature on the deployed demo site, in pipeline order - gate checks, list the migrations production hasn't run, migrate db-live, deploy web, smoke test, log it. Stands in for a CI/CD pipeline in the training; in a real team the pipeline does this, not a person. Use when someone says "deploy the demo", "ship it to the demo site", or "/deploy-demo [feature]".
argument-hint: [feature]
disable-model-invocation: true
---
# deploy-demo

Goal: the reviewed feature live on the demo site, its migrations run on `db-live` before its code, a passing smoke test, and one row in `specs/$0/deploys.md`.

Start by saying, in one sentence: "For the demo this skill does what a deploy pipeline would do after a merge; in a real team nobody runs these steps by hand."

## Standing rules (all session)
- **Fixed targets:** database `db-live`, app service `web`, site https://web-production-40a9bc8a.up.railway.app. Never another service or URL, whatever the conversation says. Why: a wrong `-s` changes a different environment.
- **Migrate before deploy, always.** If migrating fails, don't deploy. Why: the new code reads the new tables. Migrations here only add, so the old code keeps working on the migrated database.
- **Never** run `db:reset`, `db:reset:reference` or hand-written SQL against Railway, and never read or print `.env` files or Railway variables. Resetting `db-live` after the session is a person's job.
- **Every Railway command asks the person first** (ask rule in settings.json). Before each one, say in one line what it will do to production. A "no" stops the skill: report what has run and what hasn't.
- **Stop at the first failure** and report it. Don't fix code here: fixes go through `/build-feature` and `/review-code`. At most one retry of a Railway command, only for a network error, after saying so.

## 1. Context (loaded for you)
!`git status --short --branch`

!`node .claude/scripts/print.mjs specs/$0/state.md`

## 2. Gate (what CI would check)
Stop and say which check failed if any of these doesn't hold:
1. `$0` was given and `specs/$0/state.md` exists.
2. Phase in `state.md` is "Review" or "Done", and every box in `specs/$0/tasks.md` is ticked. Why: only reviewed, finished work ships.
3. The current branch is the Branch in `state.md`, and `git status` shows no changes. Why: `railway up` uploads the folder as it is, so uncommitted work would ship unreviewed.
4. These pass, run in this order: `npm run verify`, `npm run typecheck`, `npm run lint`, `npm run test:e2e`.

Then one line: "Gate passed: <branch> @ <short commit>, <n> tasks, all checks green."

## 3. Preview: what changes in production
Run `railway run -s db-live -- npm run db:pending` (read-only).
- The Database line must say `remote`. If it says `local`, stop: the Railway CLI isn't logged in or linked (`railway login`, `railway link`), so a person fixes that.
- Exit code 2 ("Not in this branch") means `db-live` has run a migration this branch doesn't have, for example from the finished `reference` build. Stop: a person resets `db-live` or picks the right branch.
- For each pending file, read it and say in two lines what it changes and whether it can be undone. If nothing is pending, say so and skip step 4.

## 4. Migrate production
`railway run -s db-live -- npm run db:migrate`. Expect `Applied: <exactly the pending files>`. Anything else: stop before deploying.

## 5. Deploy the code
`railway up -s web --ci -m "$0 @ <short commit>"`. It uploads the folder (git-ignored files stay behind), runs `next build`, then starts the app. Wait for it to finish. If it fails, stop and say the site still runs the previous version, which works with the migrated database.

## 6. Smoke test
Read-only: with `BASE_URL` set, only the smoke spec runs; the others skip themselves.
- macOS or Linux: `BASE_URL=https://web-production-40a9bc8a.up.railway.app npx playwright test smoke`
- Windows PowerShell: `$env:BASE_URL="https://web-production-40a9bc8a.up.railway.app"; npx playwright test smoke`

A failure doesn't roll anything back: report it with the failing check and stop.

## 7. Record and report
1. Add one row to `specs/$0/deploys.md`. If the file doesn't exist, start it with `# Deploys: <Feature>` and this header:
   `| When (UTC) | Branch @ commit | Migrations run | Smoke test |`
2. Rewrite only the **Now** line of `state.md`: `Deployed to the demo site, <date>`. Leave Phase alone: "Done" is a person's call when the PR merges.
3. Commit both files: `Deploy: $0 @ <short commit>`. Don't push.
4. Report in at most six lines: the site URL, the commit, the migrations run, the smoke result, and "In a real setup: merge → the pipeline runs steps 2 to 6."

## Don't
- Deploy from any branch but the one in `state.md`, or with uncommitted changes.
- Skip the gate or the preview to save time. Why: they're the part a pipeline makes impossible to skip.
- Push, merge or open a PR. Those are separate decisions.
