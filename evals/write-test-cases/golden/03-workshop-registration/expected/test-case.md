# Test cases: workshop registration (expected, human-checked)

### TC-register-01: Registering takes a seat
- **Criterion:** AC-1
- **Type:** positive
- **Persona:** Maya
- **Given:** an upcoming workshop has 3 of 15 seats taken; Maya isn't registered
- **Steps:**
  1. Open Live workshops
  2. Click "Register" on that workshop
- **Expected:** The row shows "Registered" and "4/15"

### TC-register-02: Registering twice isn't possible
- **Criterion:** AC-1
- **Type:** negative
- **Persona:** Maya
- **Given:** Maya is already registered for the workshop
- **Steps:**
  1. Open Live workshops
- **Expected:** The row shows "Registered" and no Register button; the seat count is unchanged

### TC-register-03: A full workshop explains why
- **Criterion:** AC-2
- **Type:** positive
- **Persona:** Maya
- **Given:** an upcoming workshop has 15 of 15 seats taken
- **Steps:**
  1. Open Live workshops
- **Expected:** That row shows "This session is full."

### TC-register-04: A full workshop has no Register button
- **Criterion:** AC-2
- **Type:** negative
- **Persona:** Maya
- **Given:** an upcoming workshop has 15 of 15 seats taken
- **Steps:**
  1. Open Live workshops
- **Expected:** That row has no Register button and the count stays "15/15"
