---
title: "Risk Register - Fractional coordinate save"
summary: "Technical risks of the input step with their mitigations."
status: "active"
version: "0.24.30"
---
# Risk Register - Fractional coordinate save

**Feature:** 0000075-fractional-coordinate-save
**Version:** 0.24.30

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A typed value skips a check once the step allows any number | low | low | `parseCoordinate` still checks each value | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No user relies on the step arrows moving by whole units from `min`. Likelihood medium. | The arrows move by 1 from the current value instead | open |
