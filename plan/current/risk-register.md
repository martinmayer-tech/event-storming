---
title: "Risk Register - Undo sticky delete"
summary: "Technical risks of undoing a sticky delete with their mitigations."
status: "active"
version: "0.24.0"
---
# Risk Register - Undo sticky delete

**Feature:** 0000041-undo-sticky-delete
**Version:** 0.24.0
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Ctrl+Z in a field undoes a sticky delete as well as the text | medium | medium | The page skips the keys in an input, a textarea, a select, or editable text | open |
| R-002 | technical | The server refuses the restore as an invalid update | low | medium | The restore writes the same sticky map the delete removed. A two-browser run checks it. | open |
| R-003 | security | A viewer restores a sticky | low | low | A viewer sees no button, the keys do nothing, and the server refuses a viewer write | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The stack can hold every delete of a visit. Likelihood medium. | A long visit holds more memory | open |
