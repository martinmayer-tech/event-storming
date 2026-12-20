---
title: "Risk Register - Production rehearsal"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.99"
---
# Risk Register - Production rehearsal

**Feature:** 0000147-production-rehearsal
**Version:** 0.24.99

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The rehearsal needs more memory than a small Docker VM has | medium | low | CI runs it too, and the README names the memory it needs | open |
| R-002 | technical | The allowed address opens a path into the Docker network | low | high | Only the address of coturn opens, and a test checks the list | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The coturn image keeps expanding `$(...)` in its arguments. Likelihood medium. | coturn fails to start, and the rehearsal in CI fails. | open |
