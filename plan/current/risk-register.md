---
title: "Risk Register - Stopped session status"
summary: "Technical risks of the stopped session status with their mitigations."
status: "active"
version: "0.24.6"
---
# Risk Register - Stopped session status

**Feature:** 0000050-stopped-session-status
**Version:** 0.24.6

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A browser test waits for one of the three old labels after a stop | low | low | No current flow stops a session while a test reads the status. The full Playwright run checks it. | open |
| R-002 | security | A person trusts a stopped canvas | medium | medium | The status line reads "Not syncing". | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | "Not syncing" reads clearly beside the sign-out alert. Likelihood medium. | A wording change later | open |
