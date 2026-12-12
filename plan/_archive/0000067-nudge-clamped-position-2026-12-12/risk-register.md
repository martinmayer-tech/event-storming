---
title: "Risk Register - Nudge clamped position"
summary: "Technical risks of the move target with their mitigations."
status: "active"
version: "0.24.22"
---
# Risk Register - Nudge clamped position

**Feature:** 0000067-nudge-clamped-position
**Version:** 0.24.22

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A drag outward on a far sticky leaves it in place, which can feel stuck | low | low | An inward drag or nudge brings it to the range edge | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | An inward nudge on a far axis may jump to the range edge. Likelihood medium. | A long jump in the key's direction | open |
