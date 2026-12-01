# Acceptance criteria

### AC-1: A course without a workshop completes on its last module
Flow: F1
Given Maya has 2 of 3 Resume Basics modules done
When she completes module 3
Then Resume Basics shows "Completed" on the course page and on My courses

### AC-2: A course with a workshop waits for the workshop
Flow: F2
Given Maya has 3 of 4 Interview Ready modules done
When she completes module 4
Then Interview Ready stays "In progress" and the page shows "Next: the live workshop"
