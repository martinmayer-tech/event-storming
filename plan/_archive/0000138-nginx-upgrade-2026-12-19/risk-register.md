---
title: "Risk Register - Supported nginx release"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.90"
---
# Risk Register - Supported nginx release

**Feature:** 0000138-nginx-upgrade
**Version:** 0.24.90

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The new image serves a path in another way | low | medium | A probe reads the page, an asset, and a deep link from the built image | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The stable branch suits a static page better than mainline. Likelihood medium. | A fix can reach mainline first, and the operator then raises the version. | open |
