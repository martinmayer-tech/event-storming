---
title: "Risk Register - Text limits in code points"
summary: "Technical risks of the text length fix with their mitigations."
status: "active"
version: "0.24.18"
---
# Risk Register - Text limits in code points

**Feature:** 0000063-text-length-code-points
**Version:** 0.24.18

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The `send_chat` schema loses its `maxLength`, so a client cannot read the bound from it | low | low | The description names the limit. The tool and the server refuse longer text. | open |
| R-002 | technical | The field no longer stops typing at 64, so an owner can type more | medium | low | **Add agent** names the limit and sends nothing | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No client relies on the `send_chat` schema `maxLength`. Likelihood medium. | A client sends a long text, and the tool refuses it | open |
