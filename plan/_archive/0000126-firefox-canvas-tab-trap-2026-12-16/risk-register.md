---
title: "Risk Register - Firefox keyboard test order"
summary: "Risks of the Tab direction change with their mitigations."
status: "active"
version: "0.24.76"
---
# Risk Register - Firefox keyboard test order

**Feature:** 0000126-firefox-canvas-tab-trap
**Version:** 0.24.76

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Shift+Tab passes a control that handles Shift+Tab itself | low | low | The test runs in each engine | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Every control the test reaches sits in one tab order. Likelihood medium. | A control in a dialog needs its own path | open |
