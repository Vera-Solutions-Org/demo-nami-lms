# Acceptance criteria: Learner notes

### AC-1 · Learner saves a note on a page
Given a learner reading page 2 of a Live course
When they type "Ask my mentor about gaps in my CV" in the notes panel and press Save
Then the panel shows the saved note and "Saved"

### AC-2 · The note comes back
Given a learner saved a note on page 2 of a course
When they leave the course and later open page 2 again
Then the panel shows their note

### AC-3 · Notes are private
Given Maya saved a note on a page
When another learner opens the same page
Then their notes panel is empty

### AC-4 · A note is at most 1,000 characters
Given a learner typing a note
When they try to save 1,001 characters
Then nothing is saved and the panel says "Notes can be up to 1,000 characters"

### AC-5 · Learner clears a note
Given a learner with a saved note on a page
When they press Clear and confirm
Then the note is gone, also after reopening the page

### AC-6 · Notes only on Live courses
Given a course that goes back to Draft
When a learner tries to save a note on one of its pages
Then nothing is saved
