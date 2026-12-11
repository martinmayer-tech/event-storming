---
title: "Risk Register - EventStorming session tutorial"
summary: "Technical, operational, security, and compliance risks of the session steps with their mitigations."
status: "active"
version: "0.18.0"
---
# Risk Register - EventStorming session tutorial

**Feature:** 0000027-tutorial-eventstorming
**Version:** 0.18.0
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A version 1 index points at another step once steps join | high | low | REQ-004 maps version 1 through the six original ids | open |
| R-002 | technical | A step asks for a kind the current phase palette does not offer | medium | medium | Each phase step comes before its kinds. REQ-002 AC-1 fixes the order. | open |
| R-003 | security | The note flag leaks note content | low | low | The flag is a boolean. REQ-003 AC-1 checks the snapshot holds no note text. | open |
| R-004 | operational | 0000026 tests and the browser spec count six steps | high | low | P2 updates each count that the test impact scan names | open |
| R-005 | technical | Sixteen steps feel long | medium | low | Section names and **Skip step** | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Two moved domain events show an arranged timeline. Likelihood medium. | A later row tightens the check | open |
| A-002 | Version 1 progress exists only from 0000026. Likelihood medium. | An unknown index loads as no progress | open |
