---
title: "Risk Register - Offline diff sync"
summary: "Technical and security risks of the larger socket cap with their mitigations."
status: "active"
version: "0.24.26"
---
# Risk Register - Offline diff sync

**Feature:** 0000071-offline-diff-sync
**Version:** 0.24.26

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | Many unauthenticated sockets each send a 16 MiB frame and raise server memory | low | medium | The origin check refuses foreign pages. Each frame stays capped, and the queue before sign-in stays at 5 MiB. | open |
| R-002 | technical | An offline diff over 16 MiB still loops on 1009 | low | medium | The scope names it. A canvas of 10,000 full stickies stays under the cap. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A canvas a person builds offline stays under 16 MiB of Yjs updates. Likelihood medium. | That diff still loops | open |
