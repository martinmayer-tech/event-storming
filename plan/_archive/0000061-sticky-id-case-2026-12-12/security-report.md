---
title: "Security Report - 0000061-sticky-id-case"
summary: "Security review of the sticky id case fix."
---
# Security Report - 0000061-sticky-id-case

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A canvas with two stickies that differ only in case exposes the first match over REST. | `src/sync-server/src/canvasApi.ts:390` | Low | Mitigated. The role check runs before any lookup, so a caller reaches only stickies on a canvas it may read. |
| The import builds a set of every key on the canvas. | `src/board-model/src/canvasJson.ts:205` | Low | Mitigated. A canvas holds at most the stickies its writes passed, and the file cap stays 10,000 stickies. |

## Areas checked

- Injection points: none. Each id still passes the UUID pattern before any use.
- Credential handling: unchanged. The live check printed no token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. Answers carry the stored key, as before.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. REST answers the first match, and the browser reaches both stickies.
