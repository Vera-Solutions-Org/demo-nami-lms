# Test cases: coordinator records completions (expected, human-checked)

### TC-record-01: A learner registered for a past workshop is listed
- **Criterion:** AC-1
- **Type:** positive
- **Persona:** Priya
- **Given:** a learner finished all 4 modules and was registered for a past workshop
- **Steps:**
  1. Open the coordinator page
- **Expected:** The learner is in "Record completions" with the workshop date

### TC-record-02: A learner who never registered isn't listed
- **Criterion:** AC-1
- **Type:** negative
- **Persona:** Priya
- **Given:** a learner finished all 4 modules but never registered for a workshop
- **Steps:**
  1. Open the coordinator page
- **Expected:** The learner is not in "Record completions"

### TC-record-03: Recording a completion
- **Criterion:** AC-2
- **Type:** positive
- **Persona:** Priya
- **Given:** a learner is in "Record completions"
- **Steps:**
  1. Click "Mark completed" on that learner
  2. Open the learner's My courses (as Maya, if it's Maya)
- **Expected:** The learner leaves the list; the course shows "Completed"; the completed count went up by one

### TC-record-04: Recording twice doesn't count twice
- **Criterion:** AC-2
- **Type:** negative
- **Persona:** Priya
- **Given:** a learner is in "Record completions"
- **Steps:**
  1. Double-click "Mark completed" on that learner
- **Expected:** The completed count goes up by one, not two
