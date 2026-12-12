---
title: "Security Report - 0000071-offline-diff-sync"
summary: "Security review of the larger Yjs socket cap."
---
# Security Report - 0000071-offline-diff-sync

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A socket can send one frame of up to 16 MiB before sign-in, so many sockets can raise server memory. | `src/sync-server/src/index.ts` | Medium | Accepted (ADR-0087). The origin check refuses foreign pages, each frame stays capped, and Hocuspocus caps the queue before sign-in at 5 MiB. A reverse proxy can limit connections per address. |

## Areas checked

- Injection points: unchanged. The update check still reads every SyncStep2 and Update.
- Credential handling: unchanged. The probe printed no token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- Limit WebSocket connections per client address at the reverse proxy.

## Risk register cross-check

- R-001: accepted, as the finding states.
- R-002: accepted. A diff over 16 MiB still loops on 1009, and the scope names it.
