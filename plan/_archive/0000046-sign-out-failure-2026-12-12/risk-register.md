---
title: "Risk Register - Sign-out failure"
summary: "Technical risks of the sign-out failure message with their mitigations."
status: "active"
version: "0.24.4"
---
# Risk Register - Sign-out failure

**Feature:** 0000046-sign-out-failure
**Version:** 0.24.4

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A person leaves a shared device signed in after a silent sign-out failure | medium | medium | The menu shows an alert and takes a retry. | open |
| R-002 | technical | The alert text overflows the narrow menu bar | low | low | The menu wraps its content. The browser check looks at it. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Each sign-out step tolerates a repeat. Likelihood medium. | A retry fails again and the alert shows again | open |
