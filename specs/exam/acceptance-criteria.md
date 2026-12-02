# Acceptance criteria: Exam

### AC-1 · Admin writes an exam for a course
Given a course
When the admin adds an exam with one to five picklist questions, each with four options and one marked correct
Then the course has that exam

### AC-2 · An exam has one to five questions
Given an admin writing an exam
When the exam has no questions, or more than five
Then it isn't accepted

### AC-3 · Each question has four options and exactly one correct
Given an admin writing a question
When it doesn't have exactly four options, or doesn't have exactly one option marked correct
Then it isn't accepted

### AC-4 · A Live course has an exam
Given a course without an exam
When the admin sets it Live
Then it isn't set Live

### AC-5 · The exam is the final screen
Given a learner in a Live course with an exam
When they reach the end of the course
Then the exam is the final screen

### AC-6 · Submitting the exam completes the course
Given a learner on the exam
When they pick one answer per question and submit
Then their course completion is recorded

### AC-7 · The learner sees their score
Given a learner who has submitted the exam
When the result shows
Then they see their score as a percentage, with every question weighing the same

### AC-8 · No retakes
Given a learner who has submitted the exam
When they come back to the exam
Then they can't take it again
