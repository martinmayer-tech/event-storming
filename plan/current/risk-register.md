---
title: "Risk Register - Re-invite keeps streams"
summary: "Technical risks of the close cause with their mitigations."
status: "active"
version: "0.24.23"
---
# Risk Register - Re-invite keeps streams

**Feature:** 0000068-reinvite-keeps-streams
**Version:** 0.24.23

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A removal stops closing streams | low | high | The default cause stays `access-lost`, and a test checks the removal close | open |
| R-002 | technical | A stream that opens during a role change closes through the access version check | low | low | One rare reconnect. The ADR names it. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Both member roles read the stream the same way. Likelihood medium. | A viewer stream after a role change shows the same changes, so nothing leaks | open |
