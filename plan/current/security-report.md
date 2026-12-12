---
title: "Security Report - 0000064-far-sticky-centre"
summary: "Security review of the sticky coordinate range."
---
# Security Report - 0000064-far-sticky-centre

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A modified client can still write a far sticky through Yjs, since the stored-document check accepts any finite value. | `src/board-model/src/schema.ts` | Low | Accepted. Only that sticky leaves reach, and any editor can drag it closer. A stricter check would refuse edits to older canvases. |
| The edit form allows an unchanged far value from an older canvas. | `src/canvas-web/src/StickyEditForm.tsx:26` | Low | Mitigated. The patch omits an unchanged coordinate, so no far value enters a write. |

## Areas checked

- Injection points: none. The new checks compare numbers only.
- Credential handling: unchanged. The probe printed no token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The error codes stay the same.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. A far import fails as `invalid-canvas-file` and changes nothing.
- R-002: accepted, as the first finding states.
