# Acceptance criteria: Course deadlines

### AC-1 · Admin sets a due date
Given a course in the admin area
When the admin picks a due date and saves
Then the course shows that due date in the admin area

### AC-2 · Learner sees days left
Given a Live course due on 15 March
When a learner opens the catalogue on 12 March
Then the course card shows "Due in 3 days"

### AC-3 · Overdue stands out
Given a Live course whose due date has passed
When a learner opens the catalogue
Then the course card shows "Overdue" in red

### AC-4 · A Live course needs a due date
Given a Draft course with no due date
When the admin sets it Live
Then it stays Draft and the admin sees "Set a due date first"
