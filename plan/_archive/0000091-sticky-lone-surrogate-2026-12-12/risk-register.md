---
title: "Risk Register - Sticky lone surrogate"
summary: "Technical risks of the lone surrogate check with their mitigations."
status: "active"
version: "0.24.46"
---
# Risk Register - Sticky lone surrogate

**Feature:** 0000091-sticky-lone-surrogate
**Version:** 0.24.46

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The Yjs update check refuses a lone surrogate too | low | low | Yjs encodes text as UTF-8 and never carries one | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No client sends a lone surrogate on purpose. Likelihood medium. | That client gets 400 where it got a changed sticky before | open |
