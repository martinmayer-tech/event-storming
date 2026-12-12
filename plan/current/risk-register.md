---
title: "Risk Register - Silent renewal retry"
summary: "Technical risks of the silent renewal retry fix with their mitigations."
status: "active"
version: "0.24.12"
---
# Risk Register - Silent renewal retry

**Feature:** 0000057-silent-renewal-retry
**Version:** 0.24.12

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A provider answers a dead session with a network error forever | low | medium | The status reads "Offline", and the backoff caps at one try per 30 s. | open |
| R-002 | security | A refused renewal keeps the canvas open | low | medium | The four session-ending codes still stop the session. The server still checks each token. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The provider answers a dead session with an OAuth error code. Likelihood medium. | The page retries and shows "Offline" in place of the reload prompt | open |
