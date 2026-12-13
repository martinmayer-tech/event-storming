---
title: "Security Report - 0000111-yjs-single-value-fields"
summary: "Security review of the multi-value map item check."
---
# Security Report - 0000111-yjs-single-value-fields

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A forged update hid unbounded data in a sticky field or the phase | `src/board-model/src/schema.ts`, `src/sync-server/src/updateCheck.ts` | Medium | Mitigated. The check refuses a map item with more than one value over REST and Yjs. |
| A canvas stored before this fix may hold a multi-value field | Stored canvas state | Low | Not mitigated. The next edit to that sticky fails the check. No probe found such data outside forged tests. |

## Areas checked

- Injection points: the check reads item length from the Yjs store. It reads no payload text. The refusal rule names only fixed keys.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: the `update-refused` log holds the rule, never the payload.

## Overall risk

Low after the fix. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. The full suite and Playwright run real clients with no refusal.
- R-002: mitigated. See the first finding.
