---
title: "Risk Register - Chat seq floor spec"
summary: "Risks of the chat spec fix with their mitigations."
status: "active"
version: "0.24.71"
---
# Risk Register - Chat seq floor spec

**Feature:** 0000116-chat-seq-floor-spec
**Version:** 0.24.71

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The spec text drifts from the chat store again | low | low | The guard test reads the spec | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No client treats `seq` 1 as the first message. Likelihood medium. | That client already misreads the server | open |
