---
title: "Risk Register - History merge kind"
summary: "Technical risks of the history merge fix with their mitigations."
status: "active"
version: "0.24.44"
---
# Risk Register - History merge kind

**Feature:** 0000089-history-merge-kind
**Version:** 0.24.44

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A caller passes the kind and the excerpt in the wrong order | low | low | One named change object, which typecheck checks | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No reader relies on the first kind of a merged entry. Likelihood medium. | That reader sees the later kind, as queued coalescing already gives | open |
