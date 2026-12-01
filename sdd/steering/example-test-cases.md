# Example test cases

> **Phase:** QA. The team's format. Every test case looks like these.

## Format
```
### TC-<feature>-<nn>: <short title>
- **Criterion:** <acceptance criterion ID>
- **Type:** positive | negative
- **Persona:** Maya | Dev | Priya
- **Given:** <starting state>
- **Steps:**
  1. …
- **Expected:** <what the user sees>
```

## Examples (existing features)

### TC-module-01: Completing the next module updates progress
- **Criterion:** AC-module-1
- **Type:** positive
- **Persona:** Maya
- **Given:** Maya is enrolled in Resume Basics with 1 of 3 modules done
- **Steps:**
  1. Open My courses → Resume Basics
  2. Click "Mark module complete" on Module 2
- **Expected:** Module 2 shows "done"; the course shows 2 of 3 modules and status "In progress"

### TC-module-02: Last module of a course without a workshop completes it
- **Criterion:** AC-module-2
- **Type:** positive
- **Persona:** Maya
- **Given:** Maya has 2 of 3 Resume Basics modules done
- **Steps:**
  1. Open Resume Basics
  2. Click "Mark module complete" on Module 3
- **Expected:** Status shows "Completed" on the course page and on My courses

### TC-module-03: Last module of a course with a workshop does not complete it
- **Criterion:** AC-module-2
- **Type:** negative
- **Persona:** Maya
- **Given:** Maya has 3 of 4 Interview Ready modules done
- **Steps:**
  1. Open Interview Ready
  2. Click "Mark module complete" on Module 4
- **Expected:** Status stays "In progress"; the page shows "Next: the live workshop"

### TC-register-01: A full workshop can't be joined
- **Criterion:** AC-register-2
- **Type:** negative
- **Persona:** Maya
- **Given:** an upcoming workshop has as many registrations as its capacity
- **Steps:**
  1. Open Live workshops
- **Expected:** that row shows "This session is full." and no Register button
