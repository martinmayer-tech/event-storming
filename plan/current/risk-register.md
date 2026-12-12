---
title: "Risk Register - Sticky id case"
summary: "Technical risks of the sticky id case fix with their mitigations."
status: "active"
version: "0.18.4"
---
# Risk Register - Sticky id case

**Feature:** 0000061-sticky-id-case
**Version:** 0.18.4

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A canvas holds two stickies that differ only in case | low | low | REST answers the first match. The browser still reaches both. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Only earlier imports stored an upper-case key. Likelihood medium. | REST reaches the first of two case variants only | open |
