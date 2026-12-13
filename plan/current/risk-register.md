---
title: "Risk Register - Yjs single-value fields"
summary: "Technical and security risks of the single-value field check with their mitigations."
status: "active"
version: "0.24.66"
---
# Risk Register - Yjs single-value fields

**Feature:** 0000111-yjs-single-value-fields
**Version:** 0.24.66

**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A real client could write a multi-value item, and the server would refuse its edits | low | high | The full suite and Playwright run real clients | open |
| R-002 | security | A forged update hides unbounded data in a field | high | medium | The check refuses any map item with more than one value | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | `Y.Map.set` writes one value per item. Likelihood medium. | The server refuses some client edits | open |
