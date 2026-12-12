---
title: "Risk Register - Lone surrogate storage"
summary: "Technical risks of the lone surrogate checks with their mitigations."
status: "active"
version: "0.24.39"
---
# Risk Register - Lone surrogate storage

**Feature:** 0000084-lone-surrogate-storage
**Version:** 0.24.39

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The check refuses a valid emoji by mistake | low | medium | Tests save a paired surrogate and issue an emoji name | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No client sends a lone surrogate on purpose. Likelihood medium. | That client gets 400 in place of 500 or an altered name | open |
