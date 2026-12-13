---
title: "Risk Register - Health other methods"
summary: "Technical risks of the health method fix with their mitigations."
status: "active"
version: "0.24.67"
---
# Risk Register - Health other methods

**Feature:** 0000112-health-other-methods
**Version:** 0.24.67

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A load balancer could probe `/health` with HEAD and read 404 as down | low | medium | The contract names GET as the only method | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No health probe sends HEAD or OPTIONS to `/health`. Likelihood medium. | That probe sees 404 | open |
