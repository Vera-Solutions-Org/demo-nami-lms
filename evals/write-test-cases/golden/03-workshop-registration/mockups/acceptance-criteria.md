# Acceptance criteria

### AC-1: Register for a workshop with seats left
Flow: F2
Given an upcoming workshop has 3 of 15 seats taken and Maya isn't registered
When she clicks "Register"
Then the row shows "Registered" and "4/15"

### AC-2: A full workshop can't be joined
Flow: F3
Given an upcoming workshop has 15 of 15 seats taken
When Maya opens Live workshops
Then that row shows "This session is full." and no Register button
