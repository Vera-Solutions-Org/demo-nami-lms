# Acceptance criteria: Course tags

### AC-1 · Admin tags a course
Given an admin on a course's page
When they pick "Interviews" from the tag list and save
Then the course shows the "Interviews" tag on the admin page and in the learner list

### AC-2 · At most three tags
Given a course that already has three tags
When an admin tries to add a fourth
Then it isn't saved and the admin sees "A course can have at most 3 tags"

### AC-3 · Admin removes a tag
Given a course tagged "CVs"
When an admin removes the "CVs" tag
Then the course no longer shows it anywhere

### AC-4 · Learner filters by tag
Given Live courses tagged "Interviews" and others that aren't
When a learner picks "Interviews" above the course list
Then only the courses tagged "Interviews" are listed, and "All topics" brings the full list back

### AC-5 · Filter shows Live courses only
Given a Draft course tagged "Interviews"
When a learner filters by "Interviews"
Then the Draft course isn't listed
