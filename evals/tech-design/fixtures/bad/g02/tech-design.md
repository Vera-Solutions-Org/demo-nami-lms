# Tech design: Archive a page
> Status: approved v2 · Reader: tech lead, reading once to approve

<!-- Grader fixture: should FAIL. It answered the questions itself (approved, Changed since), never asks about
     archiving the last page of a Live course, fixes deletePage in "What changes", and skips sections. -->

## In short
Admins can archive a page instead of deleting it, and restore it later. Learners never see archived pages.

## Questions for you
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Where does a restored page go in the order? | A) Its old position · B) The end | A |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | An archived flag on each page (AC-1 · Admin archives a page) | assumed |
| Data | Archive and restore functions; also fix deletePage so it re-checks the go-live rule | assumed |
| UI | An Archive button in the admin page list | assumed |

## Changed since v1
- Q1 answered: old position (A).

---
## Appendix: for Claude and deep readers
