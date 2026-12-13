---
title: "Risk Register - Memory invite order"
summary: "Technical risks of the invite order change with their mitigations."
status: "active"
version: "0.24.49"
---
# Risk Register - Memory invite order

**Feature:** 0000094-memory-invite-order
**Version:** 0.24.49

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Two invites in one millisecond order by email in PostgreSQL and by call order in memory | low | low | None needed for a display order | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No client relies on the memory order. Likelihood medium. | A test or panel sees a re-invite move to the end | open |
