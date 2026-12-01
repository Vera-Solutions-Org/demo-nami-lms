# Acceptance criteria

### AC-1: Completing the next module updates progress
Flow: F2
Given Maya is enrolled in Resume Basics with 1 of 3 modules done
When she clicks "Mark module complete" on module 2
Then module 2 shows "done" and the course shows "2 of 3 modules done"

### AC-2: Only the next module can be completed
Flow: F1
Given Maya has 1 of 3 modules done
When she opens the course
Then only module 2 has a "Mark module complete" button
