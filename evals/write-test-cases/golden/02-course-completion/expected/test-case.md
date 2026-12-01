# Test cases: automatic course completion (expected, human-checked)

### TC-completion-01: Last module completes a course without a workshop
- **Criterion:** AC-1
- **Type:** positive
- **Persona:** Maya
- **Given:** Maya has 2 of 3 Resume Basics modules done
- **Steps:**
  1. Open Resume Basics
  2. Click "Mark module complete" on module 3
- **Expected:** "Completed" shows on the course page and on My courses

### TC-completion-02: A course without a workshop isn't completed early
- **Criterion:** AC-1
- **Type:** negative
- **Persona:** Maya
- **Given:** Maya has 1 of 3 Resume Basics modules done
- **Steps:**
  1. Open Resume Basics
  2. Click "Mark module complete" on module 2
- **Expected:** The course shows "In progress", not "Completed"

### TC-completion-03: A course with a workshop shows the next step
- **Criterion:** AC-2
- **Type:** positive
- **Persona:** Maya
- **Given:** Maya has 3 of 4 Interview Ready modules done
- **Steps:**
  1. Open Interview Ready
  2. Click "Mark module complete" on module 4
- **Expected:** The page shows "Next: the live workshop"

### TC-completion-04: A course with a workshop doesn't complete on its last module
- **Criterion:** AC-2
- **Type:** negative
- **Persona:** Maya
- **Given:** Maya has 3 of 4 Interview Ready modules done
- **Steps:**
  1. Complete module 4
  2. Open My courses
- **Expected:** Interview Ready shows "In progress", not "Completed"
