---
title: "Risk Register - Event stream expiry test"
summary: "Technical risks of the expiry test fix with their mitigations."
status: "active"
version: "0.18.4"
---
# Risk Register - Event stream expiry test

**Feature:** 0000049-event-stream-expiry-test
**Version:** 0.18.4

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The test takes up to 3 s, near the 5 s Vitest timeout | medium | low | The wait for late signing lasts at most 1 s, and the token at most 1.1 s. | open |
| R-002 | technical | An overloaded runner opens the stream after more than 1 s | low | low | The failure then names the 401, which points to load. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A stream opens within 1 s on a CI runner. Likelihood medium. | The test fails as before, but only under real overload | open |
