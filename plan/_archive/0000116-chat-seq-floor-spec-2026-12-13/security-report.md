---
title: "Security Report - 0000116-chat-seq-floor-spec"
summary: "Security review of the chat sequence floor spec fix."
---
# Security Report - 0000116-chat-seq-floor-spec

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| The spec promised `seq` from 1 and cursor 0 for an empty canvas, which the server breaks | `src/sync-server/docs/openapi.yaml` | Low | Mitigated. Both descriptions state the floor and cite ADR-0054. |
| One floor serves every canvas, so an empty canvas cursor shows how far another canvas counted | `src/sync-server/src/chat.ts` | Low | Accepted by ADR-0054. The cursor holds a count, never a message or a name. |

## Areas checked

- Injection points: none. No code path changed.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: the cursor holds a number only.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. The guard test reads the spec.
