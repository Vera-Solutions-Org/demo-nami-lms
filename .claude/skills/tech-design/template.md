# Tech design: <Feature>
> Status: draft v1 · Approver: a senior engineer, reading the top once · Builder: Claude and the developer, using the appendix
> Reader test: not run yet. Once the questions are answered and the spikes are done, run `@agent-doc-reader` on this file.
> Claims verified: <added after the claim-verifier pass>

<!-- APPROVER VIEW: everything above the Appendix. A senior engineer approves from here in about 5 minutes. -->

## In short
<3–5 plain lines a non-engineer can read, no code names: the problem, what we'll build, what stays the same.>

## Decisions needed

### Business questions
<!-- Product calls: what a user can do or see, what's stored about them, who sees what, a calculation. Often "None: the spec answers them." -->
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | <one decision only the product owner can make> | A) … · B) … | <A, because …> |

### Technical questions
<!-- A senior engineer's call: real alternatives, and it's hard to reverse, crosses an agreed rule, adds a dependency or service, affects security or performance, or departs from an architecture pattern. "None" if there are none. -->
| # | Question | Options and trade-offs | Recommended |
|---|---|---|---|
| TQ1 | <one technical decision> | A) … (gain, cost) · B) … (gain, cost) | <A, because …> |

## Major changes
<!-- What the approver must know even with no choice to make: a new or changed table, existing data touched, a changed rule, an existing behaviour changed, a new route or permission, a new dependency. -->
| Change | Why | Can it be undone? |
|---|---|---|
| <the change, in words> | <AC-n or Qn/TQn it comes from> | <yes, how / no, why> |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | <what is stored, in words> | <seen / assumed / decide: Qn or TQn> |
| Data | <reads and writes, transaction boundaries in words> | … |
| Domain | <new rules> | … |
| Actions | <what the server checks> | … |
| UI | <what each persona sees> | … |
<3–4 plain-English lines: what this means for users and for the code.>

## Spikes needed
<!-- Only for a technical fact reading the code can't settle. The developer runs it; the code is thrown away and the result is written back here. "None needed." is a valid answer. -->
| # | Question (and why reading can't answer it) | How to try it | Expected | Time box | If yes / if no | Result |
|---|---|---|---|---|---|---|
| S1 | <question> | <steps> | <what we expect to see> | <minutes> | <what each outcome changes in this design> | pending |

## Risks
| Risk | What we do |
|---|---|
| <the most important risk> | <how the design prevents it, and the test that proves it; cite Rn> |
+<N> more risks in the appendix
<3–4 plain-English lines.>

## Assumptions: check these
- <assumption>. If wrong, <what changes>.

## Not doing
- <out of scope, and things found but not asked for: considered, not acting>

---
## Appendix: builder view

### Technical decisions
<!-- The routine ones Claude made: each follows an existing pattern and is easy to change later. Anything hard to reverse is a technical question above instead. -->
| Decision | Reason | Alternatives considered |
|---|---|---|
| <decision> | <reason; cite Rn> | <what else, and why not> |

### How each AC is met
- AC-1 · <title>: <the layers and functions that make it true, and the test that proves it>

### Evidence
<!-- One file per row: a claim backed by two files is two rows. The check opens each path and looks for the names.
     Verifier: confirmed / corrected (the claim was wrong and is fixed above) / not checked. -->
| Claim | Where (path → name) | Verifier |
|---|---|---|
| <a seen claim> | <path → function or component> | <confirmed> |

### More risks
| Risk | What we do |
|---|---|

### Details
<Data shapes, the transaction boundary of each write (and which Rn it applies). Code-level detail is fine here.>

### Rejected or corrected findings
- <reader or verifier finding>: <fixed how, or why rejected>
