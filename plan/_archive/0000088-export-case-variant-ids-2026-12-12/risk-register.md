---
title: "Risk Register - Export case-variant ids"
summary: "Technical risks of the export fix with their mitigations."
status: "active"
version: "0.24.43"
---
# Risk Register - Export case-variant ids

**Feature:** 0000088-export-case-variant-ids
**Version:** 0.24.43

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Export leaves out the later case variant and its content | low | low | REST and MCP already reach only the first variant. The contract states it. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A case-variant pair comes only from an import before ADR-0077 or a raw Yjs write. Likelihood medium. | None. Export handles every pair alike. | open |
