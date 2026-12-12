---
title: "Risk Register - Catch-up token"
summary: "Technical risks of the token getter with their mitigations."
status: "active"
version: "0.24.31"
---
# Risk Register - Catch-up token

**Feature:** 0000076-catch-up-token
**Version:** 0.24.31

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A failed renewal now throws before the request | low | low | Each caller already handles a thrown error | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A renewal before a REST call costs no more than the provider's renewal. Likelihood medium. | One shared renewal per expiry | open |
