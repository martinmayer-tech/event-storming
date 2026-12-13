---
title: "Risk Register - Progress length unit"
summary: "Technical risks of the code point count with their mitigations."
status: "active"
version: "0.24.48"
---
# Risk Register - Progress length unit

**Feature:** 0000093-progress-length-unit
**Version:** 0.24.48

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A stored step id now holds up to 128 UTF-16 units | low | low | canvas-web drops an unknown step id on load (`tutorialProgress.ts:122`) | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No client relies on the UTF-16 count. Likelihood medium. | That client stores a longer name, still under the body cap | open |
