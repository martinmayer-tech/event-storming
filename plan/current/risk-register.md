---
title: "Risk Register - Owner email refresh"
summary: "Technical risks of the email refresh with their mitigations."
status: "active"
version: "0.24.24"
---
# Risk Register - Owner email refresh

**Feature:** 0000069-owner-email-refresh
**Version:** 0.24.24

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The refresh write fails the column check and refuses the connection | low | medium | `verifiedEmail` drops an address over 254 characters | open |
| R-002 | security | An unverified token rewrites a stored email | low | high | The refresh reads only `verifiedEmail`, and a test checks an unverified connect | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Keycloak keeps one verified email per account. Likelihood medium. | Two member rows could share an email, and an invite matches the first | open |
