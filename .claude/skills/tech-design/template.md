# Tech design: <Feature>
> Status: draft v1 · Reader: tech lead, reading once to approve
> Reader test: <added after the doc-reader pass>

## In short
<3–5 plain lines a non-engineer can read, no code names: the problem, what we'll build, what stays the same.>

## Questions for you
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | <one decision only a person can make> | A) … · B) … | <A, because …> |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | <what is stored, in words> | <seen / assumed / decide: Qn> |
| Data | <reads and writes, transaction boundaries in words> | … |
| Domain | <new rules> | … |
| Actions | <what the server checks> | … |
| UI | <what each persona sees> | … |
<3–4 plain-English lines: what this means for users and for the code.>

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
## Appendix: for Claude and deep readers

### Evidence
<!-- One file per row: a claim backed by two files is two rows. The check opens each path and looks for the names. -->
| Claim | Where (path → name) |
|---|---|
| <a seen claim> | <path → function or component> |

### More risks
| Risk | What we do |
|---|---|

### Decisions in detail
<Data shapes, the transaction boundary of each write (and which Rn it applies), how each AC is met, alternatives considered and why not. Code-level detail is fine here.>

### Rejected reader findings
- <finding>: <why rejected>
