---
title: "Risk Register - Blank agent name"
summary: "Technical risks of the visible-character check with their mitigations."
status: "active"
version: "0.24.25"
---
# Risk Register - Blank agent name

**Feature:** 0000070-blank-agent-name
**Version:** 0.24.25

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The check refuses a name in a real script | low | medium | Letters, digits, symbols, and punctuation count as visible. A test issues Latin, CJK, Arabic, and emoji names. | open |
| R-002 | technical | Another invisible character still passes | medium | low | History keeps its fallback. The check lists the known blank characters. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No real agent name relies on invisible characters alone. Likelihood medium. | The owner picks another name | open |
