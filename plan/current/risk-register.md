---
title: "Risk Register - Import status announcement"
summary: "Technical risks of the import status fix with their mitigations."
status: "active"
version: "0.24.11"
---
# Risk Register - Import status announcement

**Feature:** 0000056-import-status-announcement
**Version:** 0.24.11

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | An empty status line adds space to the toolbar | low | low | The style sets `margin: 0`, so an empty paragraph has no height. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | None | none | closed |
