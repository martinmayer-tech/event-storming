---
title: "Risk Register - Storage error codes"
summary: "Technical and security risks of the storage-error logs with their mitigations."
status: "active"
version: "0.18.1"
---
# Risk Register - Storage error codes

**Feature:** 0000038-storage-error-codes
**Version:** 0.18.1
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A log line leaks a progress record, a subject, or a connection string | low | medium | The line takes only the canvas id and the pg code. A test checks its keys. | open |
| R-002 | operational | A lost database logs one line per failed request and floods the log | medium | low | The other stores already log the same way. Log tools can group by code. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No caller needs the store factories without a logger. Likelihood medium. | A test or tool must pass a no-op logger | open |
