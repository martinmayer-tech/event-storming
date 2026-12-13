---
title: "Risk Register - Yjs sticky list content"
summary: "Technical and security risks of the sticky list content check with their mitigations."
status: "active"
version: "0.24.68"
---
# Risk Register - Yjs sticky list content

**Feature:** 0000113-yjs-sticky-list-content
**Version:** 0.24.68

**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A real client could write list content into a sticky map, and the server would refuse its edits | low | high | The full suite and Playwright run real clients | open |
| R-002 | security | A forged update hides unbounded list content in a sticky | high | medium | The check refuses a sticky map whose list part holds a live item | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | `Y.Map` has no list API, so no client writes list content into it. Likelihood medium. | The server refuses some client edits | open |
