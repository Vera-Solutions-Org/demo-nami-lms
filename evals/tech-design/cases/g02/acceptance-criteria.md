# Acceptance criteria: Archive a page

### AC-1 · Admin archives a page
Given a course with three pages
When the admin archives page 2
Then learners see two pages, and the admin sees page 2 marked "Archived"

### AC-2 · Admin restores a page
Given a course with an archived page
When the admin restores it
Then learners see that page again

### AC-3 · Learners never see archived pages
Given a Live course with an archived page
When a learner opens the course, from the catalogue or by its URL
Then the archived page isn't shown, and the learner's page count leaves it out

### AC-4 · Delete is unchanged
Given a course with pages
When the admin deletes a page
Then it is gone for good, as today
