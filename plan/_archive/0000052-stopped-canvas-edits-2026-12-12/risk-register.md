---
title: "Risk Register - Stopped canvas edits"
summary: "Technical risks of the stopped canvas fix with their mitigations."
status: "active"
version: "0.24.7"
---
# Risk Register - Stopped canvas edits

**Feature:** 0000052-stopped-canvas-edits
**Version:** 0.24.7

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The "View only" badge shows on a stopped page and misleads | low | low | The badge keeps its own access check, and a test reads its absence. | open |
| R-002 | technical | An open edit form loses its draft when the session stops | medium | low | The edit never syncs anyway. The status explains the stop. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No path turns a stopped session back on. Likelihood medium. | The controls stay off until a reload | open |
