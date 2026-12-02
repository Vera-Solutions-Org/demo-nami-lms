# Tasks: Course tags
> 4 tasks · 2 PRs · Reader: tech lead, approve order and scope
> Reader test: 4/4 core and 2/2 own questions answered from the doc · 1 unclear spot: 1 fixed

## Plan at a glance
| # | Task | Covers | PR | Risk | Size |
|---|---|---|---|---|---|
| T1 | A tag must be one of four, at most three per course | AC-2 | 1 | low | S · ~2 files, ~50 lines |
| T2 | Store and remove a course's tags, never more than three | AC-1, AC-2, AC-3 | 1 | high | M · ~4 files, ~180 lines |
| T3 | Admin tags and untags a course on its page | AC-1, AC-3 | 2 | low | M · ~3 files, ~120 lines |
| T4 | Learner filters the course list by one tag, Live only | AC-4, AC-5 | 2 | medium | M · ~4 files, ~130 lines |

The rule comes first so the server can use it. T2 holds the risky part, the limit under two quick clicks, proven by data tests before any screen exists. PR 2 adds the two screens on top.

---
### T1 · A tag must be one of four, at most three per course
**Tech:** validation rule · unit test
**What changes**
- Domain: a rule that accepts the four tags and refuses a fourth tag on a course, with a reason.
**Works when:** the rule's tests pass for each tag, an unknown tag, and a fourth tag.
**Reviewer checks:** the limit and the list match AC-2 and the tech design (R3).
- [ ] done

### T2 · Store and remove a course's tags, never more than three
**Tech:** new table + migration · row lock · transaction · data test
**What changes**
- Database: a table linking a course to its tags, one row per course per tag.
- Backend: add a tag in one transaction that locks the course and re-counts its tags; remove a tag.
**Works when:** the data tests show two tags added at once to a course with two leave it with three, with one refused.
**Reviewer checks:** the count happens inside the locked transaction (R2, R5).
**Needs a person:** the new table means running the database migration; check what it changes before saying yes.
- [ ] done

### T3 · Admin tags and untags a course on its page
**Tech:** server action · client component · browser test
**What changes**
- UI: a tag picker with a remove button per tag on the admin's course page; the limit message from the server.
**Works when:** the admin adds "Interviews" to a course, reloads, and still sees it.
**Reviewer checks:** the action validates the tag before calling the data layer (R4).
- [ ] done

### T4 · Learner filters the course list by one tag, Live only
**Tech:** query filter · search parameter in the address bar · browser test
**What changes**
- Backend: the learner list reads tags and takes an optional tag, keeping the Live filter.
- UI: a topic filter above the learner's course list, remembered in the address bar.
**Works when:** a learner picks "Interviews" and sees only the Live courses with that tag.
**Reviewer checks:** the Live filter stays in the query (R7).
- [ ] done
