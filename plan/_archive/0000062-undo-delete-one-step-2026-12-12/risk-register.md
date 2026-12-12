---
title: "Risk Register - Undo delete one step"
summary: "Technical risks of the undo delete step fix with their mitigations."
status: "active"
version: "0.24.17"
---
# Risk Register - Undo delete one step

**Feature:** 0000062-undo-delete-one-step
**Version:** 0.24.17

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A Yjs upgrade changes the `stack-item-popped` event | low | low | The new test covers the skip case and fails on such a change | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Y.UndoManager fires `stack-item-popped` once per undo, for the item it applied. Likelihood medium. | The undo answers null, and the page announces nothing | open |
