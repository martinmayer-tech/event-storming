---
title: "Risk Register - Export sticky cap"
summary: "Technical risks of dropping the sticky count cap with their mitigations."
status: "active"
version: "0.24.51"
---
# Risk Register - Export sticky cap

**Feature:** 0000096-export-sticky-cap
**Version:** 0.24.51

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A 5 MB file of tiny stickies writes about 40,000 stickies in one import | low | medium | Import writes batches of 250, each under 1 MiB, and the file cap bounds the parse | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A canvas export stays under 5 MB in normal use. Likelihood medium. | That export still fails to import, with the size error | open |
