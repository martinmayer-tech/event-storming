---
title: "Risk Register - Email lowercase length"
summary: "Technical risks of the lower-case email check with their mitigations."
status: "active"
version: "0.24.38"
---
# Risk Register - Email lowercase length

**Feature:** 0000083-email-lowercase-length
**Version:** 0.24.38

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The memory store drops an email it kept before | low | low | Both stores now apply one rule | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No real address grows past 254 characters in lower case. Likelihood medium. | That person gets no stored email, as an over-long email does today | open |
