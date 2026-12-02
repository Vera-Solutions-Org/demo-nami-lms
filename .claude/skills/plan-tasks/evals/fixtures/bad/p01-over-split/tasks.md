# Tasks: Course tags
> 8 tasks · 3 PRs · Reader: tech lead, approve order and scope
> Reader test: 4/4 core and 2/2 own questions answered from the doc · 1 unclear spot: 1 fixed

<!-- Bad on purpose: one task per tiny step, so a five-AC feature becomes eight reviews. Should FAIL on size. -->

## Plan at a glance
| # | Task | Covers | PR | Risk | Size |
|---|---|---|---|---|---|
| T1 | The list of four tags | AC-2 | 1 | low | S · ~1 file, ~10 lines |
| T2 | At most three tags per course | AC-2 | 1 | low | S · ~2 files, ~40 lines |
| T3 | A table for course tags | AC-1 | 1 | medium | S · ~1 file, ~20 lines |
| T4 | Save a tag | AC-1 | 2 | medium | S · ~2 files, ~70 lines |
| T5 | Remove a tag | AC-3 | 2 | low | S · ~2 files, ~30 lines |
| T6 | Admin tag picker | AC-1 | 2 | low | S · ~2 files, ~70 lines |
| T7 | Admin remove button | AC-3 | 3 | low | S · ~1 file, ~30 lines |
| T8 | Learner topic filter, Live only | AC-4, AC-5 | 3 | medium | M · ~4 files, ~130 lines |

Each step is its own task so each diff is tiny.

---
### T1 · The list of four tags
**Tech:** constant list · unit test
**What changes**
- Domain: the four allowed tags.
**Works when:** the rule's test lists the four tags.
**Reviewer checks:** the list matches the one-pager (R3).
- [ ] done

### T2 · At most three tags per course
**Tech:** validation rule · unit test
**What changes**
- Domain: a rule that refuses a fourth tag, with a reason.
**Works when:** the rule's test refuses a fourth tag.
**Reviewer checks:** the limit matches AC-2 (R3).
- [ ] done

### T3 · A table for course tags
**Tech:** new table + migration
**What changes**
- Database: a table linking a course to its tags.
**Works when:** the migration runs on a fresh database.
**Reviewer checks:** a new migration file, not an edit (R12).
**Needs a person:** running the database migration.
- [ ] done

### T4 · Save a tag
**Tech:** row lock · transaction · data test
**What changes**
- Backend: add a tag in one transaction that locks the course and re-counts its tags.
**Works when:** a data test adds a tag to a course.
**Reviewer checks:** the count is inside the locked transaction (R2).
- [ ] done

### T5 · Remove a tag
**Tech:** transaction · data test
**What changes**
- Backend: remove a tag from a course.
**Works when:** a data test removes a tag.
**Reviewer checks:** one transaction (R2).
- [ ] done

### T6 · Admin tag picker
**Tech:** server action · client component · browser test
**What changes**
- UI: a tag picker on the admin's course page.
**Works when:** the admin adds a tag and sees it after a reload.
**Reviewer checks:** the action validates the tag (R4).
- [ ] done

### T7 · Admin remove button
**Tech:** server action · browser test
**What changes**
- UI: a remove button per tag on the admin's course page.
**Works when:** the admin removes a tag and it's gone after a reload.
**Reviewer checks:** the action validates the tag (R4).
- [ ] done

### T8 · Learner topic filter, Live only
**Tech:** query filter · search parameter in the address bar · browser test
**What changes**
- Backend: the learner list takes an optional tag, keeping the Live filter.
- UI: a topic filter above the learner's course list.
**Works when:** a learner picks a tag and sees only Live courses with it.
**Reviewer checks:** the Live filter stays in the query (R7).
- [ ] done
