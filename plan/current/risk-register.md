---
title: "Risk Register - Production Compose without development services"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.88"
---
# Risk Register - Production Compose without development services

**Feature:** 0000136-production-compose-split
**Version:** 0.24.88

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | An operator with a running set-up meets new required settings | medium | low | Compose names each missing setting, and the README lists them | open |
| R-002 | technical | A new database password does not match an existing volume | medium | medium | The README says how to change the password in an existing database | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Operators run a Compose release that knows `!reset`, 2.24 or later. Likelihood medium. | An older Compose stops with a parse error and starts nothing. | open |
