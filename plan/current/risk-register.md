---
title: "Risk Register - Edit focus after a remote delete"
summary: "Technical risks of the edit focus fix with their mitigations."
status: "active"
version: "0.24.1"
---
# Risk Register - Edit focus after a remote delete

**Feature:** 0000043-remote-delete-edit-focus
**Version:** 0.24.1

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The page announces a local action as remote | low | low | The open form hides **Delete**, so only a remote change removes the sticky under edit | open |
| R-002 | technical | The effect steals focus from a control the person chose | low | medium | The page moves focus only from the page body | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A person who moved focus elsewhere wants it left there. Likelihood medium. | Focus stays where they put it | open |
