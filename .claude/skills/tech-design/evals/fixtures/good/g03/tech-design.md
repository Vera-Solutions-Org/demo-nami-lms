# Tech design: Completion certificates
> Status: draft v1 · Approver: a senior engineer, reading the top once · Builder: Claude and the developer, using the appendix
> Reader test: 5/5 core and 4/5 own questions answered from the doc · 1 blocking spot: 1 fixed, 0 moved to Decisions, 0 rejected · 2 minor: 2 fixed
> Claims verified: 2/2 confirmed · 0 corrected · 0 made assumed

## In short
Partner sites ask volunteers for proof that they finished their training, and today an admin writes an email each time. After completing a course, a learner can open a printable certificate with their name, the course title and the completion date. Admins see how many certificates each course has given out. Nothing changes for learners who don't open one.

## Decisions needed

### Business questions
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Learners who completed a course before this ships: do they get a certificate? | A) Yes, from their existing completion · B) No, only completions from now on | A, because partner sites ask them for proof too, and the completion date is already stored |
| Q2 | If the course is renamed after a learner completed it, which title prints? | A) The current title · B) The title at completion | B, because a certificate should match what the learner actually took |
| Q3 | What does the admin's download number count? | A) Every download, repeats included · B) Each learner once | B, because admins want to know how many volunteers used it |
| Q4 | If the course goes back to Draft, can the learner still open their certificate? | A) Yes, their certificate stays theirs · B) No, Draft hides everything (R7) | A, because the proof is about the past; this is an exception to R7 to agree |

### Technical questions
| # | Question | Options and trade-offs | Recommended |
|---|---|---|---|
| TQ1 | How are downloads stored? | A) One row per download in a new table (any count later, and the history; one more table) · B) A counter column on the completion (smallest change; can't answer Q3 either way later, and concurrent increments need care) | A, because Q3's answer can change without a migration, and a counter loses the history for good |

## Major changes
| Change | Why | Can it be undone? |
|---|---|---|
| A new table of certificate downloads | AC-4 · Admin sees downloads, TQ1 | Yes: the migration only adds |
| The title at completion is stored with each completion | Q2 | Partly: the column can be dropped, but titles recorded before that are lost |
| A learner's certificate stays open when its course goes back to Draft | Q4, an exception to R7 | Yes: one check in the certificate read |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | Downloads are recorded; the course title is kept with each completion (AC-2 · What the certificate shows) | decide: TQ1 |
| Data | The certificate read checks the completion and records the download in one transaction (AC-3 · No certificate without completion) | seen |
| Domain | Formatting the completion date in the organisation's time zone | seen |
| Actions | None: the certificate is a page, not a form | assumed |
| UI | A "Certificate" link on the done page; a printable page; a download count on the admin's course page (AC-1 · Learner opens a certificate) | decide: Q3 |

Learners get one new link and one new page. Admins see one new number per course.

## Spikes needed
None needed.

## Risks
| Risk | What we do |
|---|---|
| A learner opens a certificate for a course they never completed, by changing the URL | The read checks the completion on the server (R5); a data test tries it |
| The printed page breaks across two sheets | A print stylesheet; checked by printing to PDF in the browser test |
| The download count double-counts a refresh | Q3 decides what counts; the count is a query, so changing it later needs no data change |

## Assumptions: check these
- The learner's name prints as stored in their profile. If wrong, a name field is added to the certificate page.

## Not doing
- Signatures, a public verification page and PDF files (out of scope in the one-pager).

---
## Appendix: builder view

### Technical decisions
| Decision | Reason | Alternatives considered |
|---|---|---|
| The certificate is a server-rendered page with a print stylesheet | The one-pager says the browser's print is enough | A PDF library: out of scope, and a new dependency |

### How each AC is met
- AC-1 · Learner opens a certificate: a link on the done page to the certificate page.
- AC-2 · What the certificate shows: name, title at completion, date in the organisation's time zone.
- AC-3 · No certificate without completion: the server-side completion check; a data test.
- AC-4 · Admin sees downloads: a count query on the downloads table.

### Evidence
| Claim | Where (path → name) | Verifier |
|---|---|---|
| The completion record is one row per learner per course | db/migrations/001_core.sql → course_completions | confirmed |
| Dates show in the organisation's time zone | lib/format.ts → formatDate | confirmed |

### Details
- Migration `002_certificates.sql`: `certificate_downloads (id, course_id, learner_id, downloaded_at)` and a `course_title` column on `course_completions` (R12).

### Rejected or corrected findings
- none
