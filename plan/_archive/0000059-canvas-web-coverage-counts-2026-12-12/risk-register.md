---
title: "Risk Register - Coverage counts"
summary: "Technical risks of the coverage count fix with their mitigations."
status: "active"
version: "0.24.2"
---
# Risk Register - Coverage counts

**Feature:** 0000059-canvas-web-coverage-counts
**Version:** 0.24.2

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A doc table with a new shape escapes the guard | low | low | The guard fails when a doc holds no Total row it can read. | open |
| R-002 | operational | A per-file count drifts while the sums still match | medium | low | Rule 3 catches a missing file. The P3 run counts each suite by hand. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Every sync-server case outside the unit list is an integration case. Likelihood medium. | The split moves, and the total stays right | open |
