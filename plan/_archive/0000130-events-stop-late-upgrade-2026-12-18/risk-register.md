---
title: "Risk Register - Events stop with a late upgrade"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.82"
---
# Risk Register - Events stop with a late upgrade

**Feature:** 0000130-events-stop-late-upgrade
**Version:** 0.24.82

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A stop lands between the check and `handleUpgrade` | low | low | Both run in one synchronous step | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | `ws` refuses upgrades once `server.close()` runs. Likelihood medium. | None, since the new check covers it | open |
