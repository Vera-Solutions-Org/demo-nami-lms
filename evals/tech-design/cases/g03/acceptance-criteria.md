# Acceptance criteria: Completion certificates

### AC-1 · Learner opens a certificate
Given a learner who completed a course
When they open "Certificate" on the course's done page
Then a printable certificate opens

### AC-2 · What the certificate shows
Given a learner who completed "Food Safety Basics" on 3 March 2026
When they open its certificate
Then it shows their full name, "Food Safety Basics" and "Completed on 3 March 2026"

### AC-3 · No certificate without completion
Given a learner who hasn't completed a course
When they open that course's certificate URL directly
Then they see "Complete the course first" and no certificate

### AC-4 · Admin sees downloads
Given learners have opened certificates for a course
When the admin opens that course
Then they see how many certificates have been downloaded
