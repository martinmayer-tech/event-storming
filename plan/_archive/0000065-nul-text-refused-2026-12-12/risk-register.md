---
title: "Risk Register - NUL text in stored records"
summary: "Technical risks of the NUL handling with their mitigations."
status: "active"
version: "0.24.20"
---
# Risk Register - NUL text in stored records

**Feature:** 0000065-nul-text-refused
**Version:** 0.24.20

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A later text column stores sticky text with U+0000 and fails the same way | low | medium | ADR-0081 states the rule for every PostgreSQL text column | open |
| R-002 | operational | The history merge path takes an excerpt from another source | low | medium | `excerptOf` is the only excerpt source, and the test covers it | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Readers accept U+FFFD in an excerpt in place of a character no one can see. Likelihood medium. | A cosmetic mark in the history panel | open |
