---
title: "Risk Register - Clean-clone baseline install"
summary: "Risks of the baseline install change with their mitigations."
status: "active"
version: "0.24.80"
---
# Risk Register - Clean-clone baseline install

**Feature:** 0000128-clean-clone-baseline-install
**Version:** 0.24.80

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | The install fails with no registry access | low | low | The build log notes it and the run uses the working tree | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The pnpm store holds the locked packages. Likelihood medium. | The install takes longer | open |
