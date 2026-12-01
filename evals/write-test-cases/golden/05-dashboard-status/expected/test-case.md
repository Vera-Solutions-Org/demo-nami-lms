# Test cases: learner dashboard status (expected, human-checked)

### TC-dashboard-01: Both courses show In progress with their counts
- **Criterion:** AC-1
- **Type:** positive
- **Persona:** Maya
- **Given:** Maya has 4 of 4 Interview Ready and 1 of 3 Resume Basics modules done
- **Steps:**
  1. Open My courses
- **Expected:** Interview Ready shows "In progress" and "4 of 4 modules done"; Resume Basics shows "In progress" and "1 of 3 modules done"

### TC-dashboard-02: Finishing the modules alone doesn't show Completed
- **Criterion:** AC-1
- **Type:** negative
- **Persona:** Maya
- **Given:** Maya has 4 of 4 Interview Ready modules done and hasn't attended a workshop
- **Steps:**
  1. Open My courses
- **Expected:** Interview Ready does not show "Completed"
