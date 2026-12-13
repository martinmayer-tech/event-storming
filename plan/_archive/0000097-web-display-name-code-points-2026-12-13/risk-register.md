---
title: "Risk Register - Web display name code points"
summary: "Technical risks of the name cut change with their mitigations."
status: "active"
version: "0.24.52"
---
# Risk Register - Web display name code points

**Feature:** 0000097-web-display-name-code-points
**Version:** 0.24.52

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A name of 64 emoji takes more room in the menu | low | low | The menu already holds 64 characters | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No test or page relies on the UTF-16 cut. Likelihood medium. | A test sees a longer name | open |
