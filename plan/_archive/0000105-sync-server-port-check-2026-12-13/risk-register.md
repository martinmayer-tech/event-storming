---
title: "Risk Register - Sync server port check"
summary: "Technical risks of the port check with their mitigations."
status: "active"
version: "0.24.60"
---
# Risk Register - Sync server port check

**Feature:** 0000105-sync-server-port-check
**Version:** 0.24.60

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | The listen error handler stays and swallows a later server error | low | medium | `createSyncServer` removes the handler once the server listens | open |
| R-002 | technical | A store opened before the failed listen stays open | low | low | `createSyncServer` stops the store when listen fails | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No deployment sets `PORT` with spaces or a sign. Likelihood medium. | That start fails with a clear line | open |
