---
title: "Risk Register - Deployment files for one server"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.100"
---
# Risk Register - Deployment files for one server

**Feature:** 0000148-server-deployment
**Version:** 0.24.100

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A lost server takes its backups with it | medium | high | The guide tells the person to copy them to another machine | open |
| R-002 | technical | A failed certificate stops the start | medium | low | The guide names the usual causes and the log to read | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Docker Compose 2.24 or later runs on the server. Likelihood medium. | Compose refuses the files with a clear message. | open |
