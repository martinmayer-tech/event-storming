---
title: "Risk Register - Collaboration tutorial"
summary: "Technical, operational, security, and compliance risks of the collaboration steps with their mitigations."
status: "active"
version: "0.19.0"
---
# Risk Register - Collaboration tutorial

**Feature:** 0000028-tutorial-collaboration
**Version:** 0.19.0
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A learner who is not the owner cannot invite | medium | low | The step body says so, and **Skip step** stays | open |
| R-002 | operational | A learner alone has nobody to invite or see | high | low | The step body names a second account, and **Skip step** stays | open |
| R-003 | security | A tutorial event leaks an email or a name | low | medium | Events are names from a fixed union. REQ-002 holds no email in the event. | open |
| R-004 | operational | 0000027 tests count 16 steps | high | low | P2 updates each count that the test impact scan names | open |
| R-005 | technical | An event from an earlier step completes a later step | medium | low | REQ-001 AC-3 counts only events after the step began | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | One presence entry per person, as ADR-0023 sets. Likelihood medium. | A second tab could complete the presence step | open |
| A-002 | Only the owner sees the invite form. Likelihood medium. | None, the server keeps the role check | open |
