# Acceptance criteria

### AC-1: The waiting list shows only learners ready to record
Flow: F1
Given a learner finished all 4 modules and was registered for a past workshop, and another finished all 4 modules but never registered
When Priya opens the coordinator page
Then only the first learner is in "Record completions"

### AC-2: Recording a completion
Flow: F2
Given a learner is in "Record completions"
When Priya clicks "Mark completed"
Then the learner leaves the list and the learner's course shows "Completed"
