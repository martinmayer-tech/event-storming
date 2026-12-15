---
title: "Risk Register - coturn certificate renewal"
summary: "Risks of the certificate reload service with their mitigations."
status: "active"
version: "0.24.73"
---
# Risk Register - coturn certificate renewal

**Feature:** 0000121-coturn-certificate-renewal
**Version:** 0.24.73

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A reload reads a half-written file pair | low | medium | coturn keeps the old context on a failed load, and the next change signals again | open |
| R-002 | security | The service gains more reach than it needs | low | medium | It runs as `nobody`, mounts the folder read-only, and opens no port | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The issuer replaces both files in `TURN_TLS_DIR`. Likelihood medium. | The hash never changes, and the restart step still applies | open |
