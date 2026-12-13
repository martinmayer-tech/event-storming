---
title: "Risk Register - API index listen host"
summary: "Technical risks of the listen address fix with their mitigations."
status: "active"
version: "0.24.55"
---
# Risk Register - API index listen host

**Feature:** 0000100-api-index-listen-host
**Version:** 0.24.55

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A reader takes `0.0.0.0` as public exposure | low | low | The overview states that Compose binds loopback | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The default port stays 1234. Likelihood medium. | The guard fails and names the new port | open |
