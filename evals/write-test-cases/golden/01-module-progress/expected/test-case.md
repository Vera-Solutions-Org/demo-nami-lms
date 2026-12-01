# Test cases: module progress (expected, human-checked)

### TC-module-01: Completing the next module updates progress
- **Criterion:** AC-1
- **Type:** positive
- **Persona:** Maya
- **Given:** Maya is enrolled in Resume Basics with 1 of 3 modules done
- **Steps:**
  1. Open My courses → Resume Basics
  2. Click "Mark module complete" on module 2
- **Expected:** Module 2 shows "done"; the course shows "2 of 3 modules done"

### TC-module-02: Clicking twice doesn't count a module twice
- **Criterion:** AC-1
- **Type:** negative
- **Persona:** Maya
- **Given:** Maya has 1 of 3 modules done
- **Steps:**
  1. Open Resume Basics
  2. Double-click "Mark module complete" on module 2
- **Expected:** The course shows "2 of 3 modules done", not 3

### TC-module-03: Only the next module has a complete button
- **Criterion:** AC-2
- **Type:** positive
- **Persona:** Maya
- **Given:** Maya has 1 of 3 modules done
- **Steps:**
  1. Open Resume Basics
- **Expected:** Module 2 has "Mark module complete"; modules 1 and 3 don't

### TC-module-04: A later module can't be completed out of order
- **Criterion:** AC-2
- **Type:** negative
- **Persona:** Maya
- **Given:** Maya has 1 of 3 modules done
- **Steps:**
  1. Open Resume Basics
  2. Look at module 3
- **Expected:** Module 3 has no "Mark module complete" button
