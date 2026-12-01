# Testing scope by feature type

> **Phase:** QA. Which kinds of test each kind of feature needs. QA writes test cases from the **specs**, not the code.

| Feature type | Must have | Should have |
|---|---|---|
| **New business rule** (status, eligibility, completion) | Unit tests for every branch · one end-to-end case per user-visible outcome | Boundary cases (exactly at capacity, last module, same-day) |
| **New or changed screen** | Happy path per persona that uses it · empty state · what the user sees after the action | Phone-width check · keyboard-only check |
| **Data write** (form, button) | The change is visible after the action · double submit does nothing harmful · invalid input is rejected | The matching analytics event is recorded |
| **Permission or ownership** | The right persona can act · the wrong persona or record cannot | |
| **Cross-persona flow** (one persona's action changes another's screen) | One case per persona in the flow, in order | Timing: the change shows without manual steps |

## Every feature
- At least **one test case per acceptance criterion**, with the criterion's ID.
- At least **one negative case** per criterion (what must *not* happen).
- Cases are independent: each sets up its own starting state.

## Not in scope
Load testing, cross-browser beyond Chromium, email/SMS.
