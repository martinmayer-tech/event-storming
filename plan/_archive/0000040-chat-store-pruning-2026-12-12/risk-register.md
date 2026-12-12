---
title: "Risk Register - Chat store pruning"
summary: "Technical risks of the chat store sweep with their mitigations."
status: "active"
version: "0.18.2"
---
# Risk Register - Chat store pruning

**Feature:** 0000040-chat-store-pruning
**Version:** 0.18.2
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A browser drops a new message as a duplicate after a canvas drop resets `seq` | medium | low | The sequence floor keeps `seq` above every number a reader saw | open |
| R-002 | technical | A sweep over many canvases delays one request | low | low | The sweep runs at most once a minute and visits each canvas once | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A server with no chat calls needs no sweep. Likelihood medium. | Expired messages stay in memory until the next call | open |
