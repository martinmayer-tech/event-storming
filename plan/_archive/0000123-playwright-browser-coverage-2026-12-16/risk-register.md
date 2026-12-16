---
title: "Risk Register - Playwright browser coverage"
summary: "Risks of running the suite in three engines with their mitigations."
status: "active"
version: "0.24.75"
---
# Risk Register - Playwright browser coverage

**Feature:** 0000123-playwright-browser-coverage
**Version:** 0.24.75

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A new engine adds flaky timing | medium | medium | CI keeps 1 retry, and a flaky test gets a roadmap row | open |
| R-002 | operational | The CI job runs longer | high | low | NFR-002 caps the extra time at 5 minutes | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | GitHub runners reach the Playwright download hosts. Likelihood medium. | The CI install fails, and the PR stays red | open |
