---
title: "Risk Register - Share panel refresh"
summary: "Technical risks of the reload with their mitigations."
status: "active"
version: "0.24.28"
---
# Risk Register - Share panel refresh

**Feature:** 0000073-share-panel-refresh
**Version:** 0.24.28

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A failed reload replaces the refusal text | low | low | The panel sets the refusal after the reload ends | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | One extra list request after a refusal costs little. Likelihood medium. | One more request per refused click | open |
