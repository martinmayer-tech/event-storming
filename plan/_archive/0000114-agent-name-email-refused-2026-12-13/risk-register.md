---
title: "Risk Register - Agent name email refused"
summary: "Risks of the agent name email check with their mitigations."
status: "active"
version: "0.24.69"
---
# Risk Register - Agent name email refused

**Feature:** 0000114-agent-name-email-refused
**Version:** 0.24.69

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | compliance | An agent name shows an email address to every member | high | medium | Issue refuses `@`, and the resolver hides a stored one | open |
| R-002 | technical | A stored token whose name holds `@` changes its display name | low | low | The fallback keeps the token id prefix | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No client names agent tokens with `@` on purpose. Likelihood medium. | That client gets 400 and picks another name | open |
