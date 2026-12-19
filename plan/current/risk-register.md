---
title: "Risk Register - Size and rate limits for signed-in users"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.87"
---
# Risk Register - Size and rate limits for signed-in users

**Feature:** 0000135-signed-in-user-limits
**Version:** 0.24.87

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A real canvas or agent meets a limit | low | medium | The sticky cap is ten times the target, and the page and the API name the limit | open |
| R-002 | technical | A full canvas refuses an offline edit, and the page stops | low | medium | The page checks the cap before each add, import, and undo | open |
| R-003 | technical | Two claims at once pass the owner cap | low | low | A lock per owner orders the claims, and a test runs them together | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No real person owns 500 canvases. Likelihood medium. | That person cannot claim another canvas until an operator raises the cap. | open |
