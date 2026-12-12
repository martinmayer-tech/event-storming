---
title: "Security Report - 0000040-chat-store-pruning"
summary: "Security review of the chat store sweep."
---
# Security Report - 0000040-chat-store-pruning

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| Many canvases make one sweep slow, which delays one request | `src/sync-server/src/chat.ts`, `sweep` | Low | The sweep runs at most once a minute. It took 10.3 ms over 20,000 canvases. |
| A flood of sends from new actors grows the sender map for one window | `src/sync-server/src/chat.ts` and `src/sync-server/src/rateLimit.ts` | Low | Each actor needs a valid token. The limiter drops idle keys at the next send after the window. |

## Areas checked

- Injection points: none new. The limiter key is a JSON array, so ids with a newline can't collide.
- Credential handling: no change.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: expired messages now leave memory, which reduces exposure.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001 (duplicate `seq` after a drop): mitigated. The floor keeps `seq` rising, and the module run confirmed it.
- R-002 (slow sweep): mitigated. 10.3 ms over 20,000 canvases.
