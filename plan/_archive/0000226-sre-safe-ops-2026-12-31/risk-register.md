---
title: "Risk Register - Safe server operations"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.1.0"
---
# Risk Register - Safe server operations

**Feature:** 0000226-sre-safe-ops
**Version:** e2e 0.56.0

**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A rollback that restores the backup loses edits made on the new version | low | medium | It restores only when the schema changed, and the window is the minutes of the update | open |
| R-002 | operational | `rebuild.sh` runs on a live server and replaces its data | low | high | It refuses while the canvas database holds canvases | open |
| R-003 | operational | Hourly drills on a large database run past the interval | low | low | The next backup waits for the drill, and the monitor alerts after two hours | open |
| R-004 | technical | Cold image builds in CI pass the 20-minute target | medium | low | The ADR records the measured time, and the job limit is 40 minutes | open |
| R-005 | security | A script prints a secret from the settings | low | high | Scripts print only names, commits, and counts, and the tests check the output | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | An old version starts on a schema that a newer version extended. Likelihood medium. | None, because a schema change makes the rollback restore the backup. | open |
